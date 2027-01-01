import { useCallback, useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as DocumentPicker from "expo-document-picker";
import { Paperclip, TrendingDown, TrendingUp, X } from "lucide-react-native";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { SelectField } from "@/components/ui/SelectModal";
import { Skeleton } from "@/components/ui/Skeleton";
import { DialogDelete } from "@/components/ui/DialogDelete";
import { CategoryPicker } from "./CategoryPicker";
import { AddCategoryModal } from "./AddCategoryModal";
import { TransferFormModal } from "./TransferFormModal";
import { useAuth } from "@/providers/AuthProvider";
import { useToast } from "@/providers/ToastProvider";
import { usePreferences } from "@/providers/PreferencesProvider";
import { useUserAccounts } from "@/hooks/useAccountsQuery";
import { useCategories, useDeleteCategory } from "@/hooks/useCategoriesQuery";
import {
  useCreateTransaction,
  useUpdateTransaction,
} from "@/hooks/useTransactionsQuery";
import { emitBuddyReaction, formatShortRupiah } from "@/lib/buddyEvents";
import {
  canDeleteCategory,
  prepareScopedCategories,
} from "@/lib/categoryHelpers";
import { formatMoney } from "@/lib/accountHelpers";
import { appendFileToFormData, asset, getErrorMessage } from "@/lib/api";
import type { Scope } from "@/types/account";
import type { Category } from "@/types/category";
import type {
  Transaction,
  TransactionPayload,
  TransactionType,
} from "@/types/transaction";

type TransactionSheetProps = {
  open: boolean;
  mode: "create" | "edit";
  transaction?: Transaction | null;
  defaultType?: TransactionType;
  scope?: Scope;
  groupId?: string | null;
  isGroupAdmin?: boolean;
  onClose: () => void;
  onSuccess?: () => void;
};

function TransactionSheetBody({
  mode,
  transaction,
  defaultType = "expense",
  scope = "personal",
  groupId = null,
  isGroupAdmin = false,
  onClose,
  onSuccess,
}: Omit<TransactionSheetProps, "open">) {
  const insets = useSafeAreaInsets();
  const { isDark } = usePreferences();
  const { user } = useAuth();
  const { toastError, toastSuccess } = useToast();

  const activeScope: Scope =
    mode === "edit" && transaction ? transaction.scope : scope;
  const activeGroupId =
    mode === "edit" && transaction ? (transaction.group_id ?? null) : groupId;

  const accountsQuery = useUserAccounts(user?.data?.id);
  const categoriesQuery = useCategories(
    activeScope === "group" ? activeGroupId : null,
    true,
  );
  const createTx = useCreateTransaction();
  const updateTx = useUpdateTransaction();
  const deleteCategory = useDeleteCategory();

  const [transactionType, setTransactionType] = useState<TransactionType>(
    mode === "edit" && transaction ? transaction.type : defaultType,
  );
  const [accountId, setAccountId] = useState(
    mode === "edit" && transaction
      ? (transaction.transaction_lines?.[0]?.account_id ?? "")
      : "",
  );
  const [amount, setAmount] = useState(
    mode === "edit" && transaction
      ? String(Math.abs(transaction.total_amount ?? 0))
      : "",
  );
  const [title, setTitle] = useState(
    mode === "edit" && transaction ? (transaction.title ?? "") : "",
  );
  const [description, setDescription] = useState(
    mode === "edit" && transaction ? (transaction.description ?? "") : "",
  );
  const [selectedCategory, setSelectedCategory] = useState<
    Category | undefined
  >(() =>
    mode === "edit" && transaction
      ? {
          id: transaction.category_id,
          group_id: transaction.group_id ?? null,
          owner_user_id: null,
          name: transaction.category?.name ?? "Kategori",
          type: transaction.type,
          color: transaction.category?.color ?? undefined,
          icon: transaction.category?.icon ?? "Circle",
        }
      : undefined,
  );
  const [files, setFiles] = useState<DocumentPicker.DocumentPickerAsset[]>([]);
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(
    null,
  );

  const isSubmitting = createTx.isPending || updateTx.isPending;

  const scopedAccounts = useMemo(() => {
    const all = accountsQuery.data?.data ?? [];
    if (activeScope === "group") {
      if (!activeGroupId) return [];
      return all.filter(
        (acc) => acc.scope === "group" && acc.group_id === activeGroupId,
      );
    }
    return all.filter((acc) => acc.scope === "personal");
  }, [accountsQuery.data?.data, activeGroupId, activeScope]);

  const effectiveAccountId = useMemo(() => {
    if (accountId && scopedAccounts.some((acc) => acc.id === accountId)) {
      return accountId;
    }
    return scopedAccounts[0]?.id ?? "";
  }, [accountId, scopedAccounts]);

  const { categories: filteredCategories } = useMemo(
    () =>
      prepareScopedCategories(categoriesQuery.data ?? [], {
        type: transactionType,
        scope: activeScope,
        groupId: activeGroupId,
        userId: user?.data?.id,
        selectedCategory: mode === "edit" ? selectedCategory : undefined,
      }),
    [
      activeGroupId,
      activeScope,
      categoriesQuery.data,
      mode,
      selectedCategory,
      transactionType,
      user?.data?.id,
    ],
  );

  const checkCanDeleteCategory = useCallback(
    (cat: Category) =>
      canDeleteCategory(cat, {
        userId: user?.data?.id,
        scope: activeScope,
        groupId: activeGroupId,
        isGroupAdmin,
      }),
    [activeGroupId, activeScope, isGroupAdmin, user?.data?.id],
  );

  const handleConfirmDeleteCategory = async () => {
    if (!categoryToDelete || deleteCategory.isPending) return;
    try {
      await deleteCategory.mutateAsync({
        id: categoryToDelete.id,
        groupId: categoryToDelete.group_id,
      });
      if (selectedCategory?.id === categoryToDelete.id) {
        setSelectedCategory(undefined);
      }
      toastSuccess("Kategori berhasil dihapus");
      setCategoryToDelete(null);
    } catch (e) {
      toastError(getErrorMessage(e, "Gagal menghapus kategori."));
    }
  };

  const handlePickFiles = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        multiple: true,
        type: ["application/pdf", "image/*"],
      });
      if (!res.canceled) setFiles(res.assets);
    } catch (e) {
      toastError(getErrorMessage(e, "Gagal memilih lampiran."));
    }
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;
    if (!selectedCategory?.id) {
      toastError("Kategori wajib dipilih");
      return;
    }
    if (!effectiveAccountId) {
      toastError("Akun wajib dipilih");
      return;
    }
    const numericAmount = Number(String(amount).replace(",", "."));
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      toastError("Nominal harus lebih dari 0");
      return;
    }
    if (!title.trim()) {
      toastError("Judul transaksi wajib diisi");
      return;
    }

    const payload: TransactionPayload = {
      category_id: selectedCategory.id,
      account_id: effectiveAccountId,
      title: title.trim(),
      type: transactionType,
      total_amount: numericAmount,
      scope: activeScope,
      description: description.trim() || undefined,
      ...(mode === "create" ? { date: new Date().toISOString() } : {}),
      ...(activeScope === "group" && activeGroupId
        ? { group_id: activeGroupId }
        : {}),
    };

    let body: TransactionPayload | FormData = payload;
    if (files.length > 0) {
      const form = new FormData();
      for (const [k, v] of Object.entries(payload)) {
        if (v !== undefined && v !== null) form.append(k, String(v));
      }
      for (const f of files) {
        await appendFileToFormData(form, "attachments", {
          uri: f.uri,
          name: f.name,
          mimeType: f.mimeType || "application/octet-stream",
          webFile: (f as { file?: File }).file ?? null,
        });
      }
      body = form;
    }

    try {
      if (mode === "edit" && transaction) {
        await updateTx.mutateAsync({ id: transaction.id, payload: body });
        toastSuccess("Berhasil memperbarui transaksi");
      } else {
        await createTx.mutateAsync(body);
        const isIncome = transactionType === "income";
        const shortAmount = formatShortRupiah(numericAmount);
        emitBuddyReaction({
          type: isIncome ? "income" : "expense",
          tag: isIncome ? "Pemasukan Masuk" : "Pengeluaran Tercatat",
          message: isIncome
            ? `Yeay! Pemasukan +Rp${shortAmount} tercatat. Arus kas makin sehat!`
            : `Pengeluaran -Rp${shortAmount} tercatat. Tetap pantau anggaranmu ya!`,
          burstType: isIncome ? "income" : "expense",
          burstLabel: `${isIncome ? "+" : "-"}Rp${shortAmount}`,
          durationMs: 3600,
        });
        toastSuccess("Berhasil membuat transaksi");
      }
      onClose();
      onSuccess?.();
    } catch (e) {
      toastError(
        getErrorMessage(
          e,
          mode === "edit"
            ? "Gagal memperbarui transaksi."
            : "Gagal membuat transaksi.",
        ),
      );
    }
  };

  const accountOptions = scopedAccounts.map((acc) => ({
    value: acc.id,
    label: acc.name,
    sublabel: formatMoney(acc.balance ?? 0, acc.currency || "IDR"),
    badge: acc.type,
  }));

  const isBlocked =
    accountsQuery.isLoading ||
    categoriesQuery.isLoading ||
    isSubmitting ||
    scopedAccounts.length === 0;

  return (
    <>
      <View
        style={{ paddingBottom: Math.max(insets.bottom, 16) }}
        className="h-[90%] rounded-t-2xl border-t border-border bg-card"
      >
        <View className="flex-row items-start justify-between border-b border-border px-5 py-4">
          <View className="flex-1 pr-3">
            <Text className="text-lg font-semibold text-foreground">
              {mode === "edit" ? "Edit transaksi" : "Buat transaksi baru"}
            </Text>
            <Text className="mt-0.5 text-xs text-muted-foreground">
              {mode === "edit"
                ? "Ubah detail transaksi kamu di form berikut lalu simpan perubahannya"
                : "Isi detail transaksi kamu di form berikut dan simpan untuk menambahkannya"}
            </Text>
          </View>
          <Pressable
            hitSlop={8}
            disabled={isSubmitting}
            onPress={onClose}
            className="rounded-lg p-1.5"
          >
            <X size={18} color={isDark ? "#a1a1aa" : "#71717a"} />
          </Pressable>
        </View>

        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="gap-4 px-5 py-4"
        >
          <View className="gap-2">
            <Text className="text-sm font-medium text-foreground">
              Jenis Transaksi
            </Text>
            <View className="flex-row gap-1 rounded-lg bg-muted p-1">
              <Pressable
                disabled={isSubmitting}
                onPress={() => {
                  setTransactionType("expense");
                  setSelectedCategory(undefined);
                }}
                className={`will-change-variable flex-1 flex-row items-center justify-center gap-2 rounded-md py-2.5 ${
                  transactionType === "expense" ? "bg-card shadow-sm" : ""
                }`}
              >
                <TrendingDown size={16} color="#ef4444" />
                <Text
                  className={`text-sm font-medium ${
                    transactionType === "expense"
                      ? "text-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  Pengeluaran
                </Text>
              </Pressable>
              <Pressable
                disabled={isSubmitting}
                onPress={() => {
                  setTransactionType("income");
                  setSelectedCategory(undefined);
                }}
                className={`will-change-variable flex-1 flex-row items-center justify-center gap-2 rounded-md py-2.5 ${
                  transactionType === "income" ? "bg-card shadow-sm" : ""
                }`}
              >
                <TrendingUp size={16} color="#10b981" />
                <Text
                  className={`text-sm font-medium ${
                    transactionType === "income"
                      ? "text-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  Pemasukan
                </Text>
              </Pressable>
            </View>
          </View>

          <View className="gap-1.5">
            <Text className="text-sm font-medium text-foreground">
              Pilih Akun
            </Text>
            {accountsQuery.isLoading ? (
              <Skeleton className="h-11 w-full rounded-lg" />
            ) : accountsQuery.isError ? (
              <View className="rounded-lg border border-red-200 bg-red-50 p-3 dark:border-red-900 dark:bg-red-950/30">
                <Text className="text-xs text-red-600 dark:text-red-400">
                  Gagal memuat akun
                </Text>
                <Button
                  variant="outline"
                  size="sm"
                  label="Coba lagi"
                  onPress={() => void accountsQuery.refetch()}
                  className="mt-2 self-start"
                />
              </View>
            ) : (
              <>
                <SelectField
                  title="Pilih Akun"
                  value={effectiveAccountId}
                  options={accountOptions}
                  onValueChange={setAccountId}
                  placeholder="Pilih akun"
                  disabled={isSubmitting || scopedAccounts.length === 0}
                />
                {scopedAccounts.length === 0 && (
                  <Text className="text-xs text-amber-600 dark:text-amber-400">
                    Belum ada rekening yang sesuai. Tambahkan rekening terlebih
                    dahulu.
                  </Text>
                )}
              </>
            )}
          </View>

          <View className="gap-1.5">
            <Text className="text-sm font-medium text-foreground">Nominal</Text>
            <Input
              value={amount}
              onChangeText={setAmount}
              placeholder="10000"
              keyboardType="decimal-pad"
              editable={!isSubmitting}
            />
          </View>

          <View className="gap-1.5">
            <Text className="text-sm font-medium text-foreground">Judul</Text>
            <Input
              value={title}
              onChangeText={setTitle}
              placeholder={
                transactionType === "income"
                  ? "cth: Gaji bulanan"
                  : "cth: beli kopi dan makan"
              }
              editable={!isSubmitting}
            />
          </View>

          <View className="gap-1.5">
            <Text className="text-sm font-medium text-foreground">
              Category
            </Text>
            {categoriesQuery.isLoading ? (
              <View className="gap-3">
                <Skeleton className="h-10 w-full rounded-lg" />
                <View className="flex-row gap-2">
                  <Skeleton className="h-20 flex-1 rounded-lg" />
                  <Skeleton className="h-20 flex-1 rounded-lg" />
                  <Skeleton className="h-20 flex-1 rounded-lg" />
                </View>
              </View>
            ) : categoriesQuery.isError ? (
              <View className="rounded-lg border border-red-200 bg-red-50 p-3 dark:border-red-900 dark:bg-red-950/30">
                <Text className="text-xs text-red-600 dark:text-red-400">
                  Gagal memuat kategori
                </Text>
                <Button
                  variant="outline"
                  size="sm"
                  label="Coba lagi"
                  onPress={() => void categoriesQuery.refetch()}
                  className="mt-2 self-start"
                />
              </View>
            ) : (
              <CategoryPicker
                data={filteredCategories}
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
                onAddNew={() => setShowAddCategory(true)}
                canDeleteCategory={checkCanDeleteCategory}
                onDeleteCategory={setCategoryToDelete}
                initialVisibleCount={6}
              />
            )}
          </View>

          <View className="gap-1.5">
            <Text className="text-sm font-medium text-foreground">
              Deskripsi
            </Text>
            <Textarea
              value={description}
              onChangeText={setDescription}
              placeholder="Catatan tambahan (opsional)"
              editable={!isSubmitting}
            />
          </View>

          <View className="gap-2">
            {mode === "edit" &&
              transaction?.attachments?.map((att) => (
                <Button
                  key={att.id}
                  variant="outline"
                  size="sm"
                  onPress={() => void Linking.openURL(asset(att.file_url))}
                  className="justify-start"
                >
                  <Paperclip size={14} color="#059669" />
                  <Text
                    numberOfLines={1}
                    className="flex-1 text-xs text-foreground"
                  >
                    {att.file_name}
                  </Text>
                </Button>
              ))}
            <View className="flex-row items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onPress={() => void handlePickFiles()}
                disabled={isSubmitting}
                className="flex-1"
              >
                <Paperclip size={14} color={isDark ? "#a1a1aa" : "#71717a"} />
                <Text className="text-xs font-medium text-foreground">
                  {files.length > 0
                    ? `Lampiran (${files.length})`
                    : "Tambah Lampiran"}
                </Text>
              </Button>
              {files.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  label="Hapus"
                  onPress={() => setFiles([])}
                  textClassName="text-red-600 dark:text-red-400"
                />
              )}
            </View>
          </View>
        </ScrollView>

        <View className="gap-2 border-t border-border px-5 pt-3">
          <Button
            label="Save changes"
            onPress={() => void handleSubmit()}
            disabled={isBlocked}
            loading={isSubmitting}
          />
          <Button
            variant="outline"
            label="Close"
            onPress={onClose}
            disabled={isSubmitting}
          />
        </View>
      </View>

      <AddCategoryModal
        open={showAddCategory}
        onClose={() => setShowAddCategory(false)}
        onCreated={(cat) => {
          setSelectedCategory(cat);
          setTransactionType(cat.type);
        }}
        defaultType={transactionType}
        scope={activeScope}
        groupId={activeGroupId}
      />

      <DialogDelete
        open={Boolean(categoryToDelete)}
        title="Hapus kategori?"
        description={
          categoryToDelete
            ? `Apakah Anda yakin ingin menghapus kategori "${categoryToDelete.name}"? Kategori yang sudah digunakan pada transaksi tidak dapat dihapus.`
            : undefined
        }
        onClose={() => {
          if (!deleteCategory.isPending) setCategoryToDelete(null);
        }}
        onDelete={() => void handleConfirmDeleteCategory()}
        isLoading={deleteCategory.isPending}
      />
    </>
  );
}

export function TransactionSheet(props: TransactionSheetProps) {
  if (props.mode === "edit" && props.transaction?.is_transfer) {
    return (
      <TransferFormModal
        open={props.open}
        editTransactionId={props.transaction.id}
        onClose={props.onClose}
        onSuccess={props.onSuccess}
      />
    );
  }
  return (
    <Modal
      visible={props.open}
      transparent
      animationType="slide"
      onRequestClose={props.onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1 justify-end bg-black/50"
      >
        {props.open && (
          <TransactionSheetBody
            key={`${props.mode}-${props.transaction?.id ?? props.defaultType ?? "new"}`}
            {...props}
          />
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
}
