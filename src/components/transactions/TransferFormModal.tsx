import { useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowRightLeft, X } from "lucide-react-native";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { SelectField } from "@/components/ui/SelectModal";
import { Skeleton } from "@/components/ui/Skeleton";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { useAuth } from "@/providers/AuthProvider";
import { useToast } from "@/providers/ToastProvider";
import { usePreferences } from "@/providers/PreferencesProvider";
import { useUserAccounts } from "@/hooks/useAccountsQuery";
import { useCategories } from "@/hooks/useCategoriesQuery";
import { useUserGroups } from "@/hooks/useGroupsQuery";
import {
  useCreateTransfer,
  useTransferDetail,
  useUpdateTransfer,
} from "@/hooks/useTransactionsQuery";
import { formatMoney } from "@/lib/accountHelpers";
import { getErrorMessage } from "@/lib/api";
import { emitBuddyReaction, formatShortRupiah } from "@/lib/buddyEvents";
import type { Account } from "@/types/account";
import type { Category } from "@/types/category";
import type { TransferRequest } from "@/types/transfer";

const getTodayDateInput = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const toIsoDateTime = (dateInput: string): string => {
  if (!dateInput || dateInput === getTodayDateInput()) {
    return new Date().toISOString();
  }
  const parsed = new Date(`${dateInput}T12:00:00+07:00`);
  return Number.isNaN(parsed.getTime())
    ? new Date().toISOString()
    : parsed.toISOString();
};

function findDefaultTransferCategory(
  categories: Category[],
  userId?: string,
  fromAccount?: Account,
  toAccount?: Account,
): Category | undefined {
  const matches = categories.filter(
    (cat) => cat.name.trim().toLowerCase() === "transfer",
  );
  if (matches.length === 0) return undefined;

  const personalMatch = matches.find(
    (cat) => !cat.group_id && Boolean(userId) && cat.owner_user_id === userId,
  );
  if (personalMatch) return personalMatch;

  const allowedGroupIds = new Set(
    [fromAccount?.group_id, toAccount?.group_id].filter(Boolean) as string[],
  );
  if (allowedGroupIds.size > 0) {
    const groupMatch = matches.find(
      (cat) => Boolean(cat.group_id) && allowedGroupIds.has(cat.group_id!),
    );
    if (groupMatch) return groupMatch;
  }

  return matches.find((cat) => !cat.group_id && !cat.owner_user_id);
}

const stripTransferTitleSuffix = (rawTitle: string): string => {
  return rawTitle
    .trim()
    .replace(/\s*\(Transfer (Out|In)\)\s*$/i, "")
    .trim();
};

const extractTransferUserDescription = (rawDesc?: string | null): string => {
  if (!rawDesc) return "";
  const trimmed = rawDesc.trim();
  if (!trimmed) return "";
  const lower = trimmed.toLowerCase();
  if (lower.startsWith("transfer ke ") || lower.startsWith("transfer dari ")) {
    return "";
  }
  const suffixMatch = trimmed.match(/\s*\(Transfer (ke|dari) [^)]+\)\s*$/i);
  if (suffixMatch && suffixMatch.index !== undefined) {
    return trimmed.slice(0, suffixMatch.index).trim();
  }
  return trimmed;
};

type TransferFormModalProps = {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  defaultFromAccountId?: string;
  defaultToAccountId?: string;
  editTransactionId?: string | null;
};

function TransferFormBody({
  onClose,
  onSuccess,
  defaultFromAccountId,
  defaultToAccountId,
  editTransactionId,
}: Omit<TransferFormModalProps, "open">) {
  const isEditMode = Boolean(editTransactionId);
  const insets = useSafeAreaInsets();
  const { isDark } = usePreferences();
  const { user } = useAuth();
  const { toastError, toastSuccess } = useToast();

  const accountsQuery = useUserAccounts(user?.data?.id);
  const categoriesQuery = useCategories(null, true);
  const groupsQuery = useUserGroups(user?.data?.id);
  const transferDetailQuery = useTransferDetail(editTransactionId);
  const createTransferMutation = useCreateTransfer();
  const updateTransferMutation = useUpdateTransfer();

  const isMutating =
    createTransferMutation.isPending || updateTransferMutation.isPending;

  const [hydratedId, setHydratedId] = useState<string | null>(null);
  const [fromAccountId, setFromAccountId] = useState(
    defaultFromAccountId ?? "",
  );
  const [toAccountId, setToAccountId] = useState(defaultToAccountId ?? "");
  const [existingCategoryId, setExistingCategoryId] = useState<string | null>(
    null,
  );
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(getTodayDateInput);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const transferDetail = transferDetailQuery.data;
  if (isEditMode && editTransactionId && transferDetail && hydratedId !== editTransactionId) {
    setHydratedId(editTransactionId);
    const expTx = transferDetail.expense_transaction;
    const incTx = transferDetail.income_transaction;
    setFromAccountId(expTx?.transaction_lines?.[0]?.account_id ?? "");
    setToAccountId(incTx?.transaction_lines?.[0]?.account_id ?? "");
    setExistingCategoryId(expTx?.category_id ?? null);
    setTitle(stripTransferTitleSuffix(expTx?.title ?? ""));
    setAmount(String(Math.abs(expTx?.total_amount ?? 0)));
    setDate(expTx?.date || getTodayDateInput());
    setDescription(extractTransferUserDescription(expTx?.description));
  }

  const existingFromId =
    transferDetail?.expense_transaction?.transaction_lines?.[0]?.account_id ??
    "";
  const existingToId =
    transferDetail?.income_transaction?.transaction_lines?.[0]?.account_id ??
    "";

  const activeAccounts = useMemo(
    () =>
      (accountsQuery.data?.data ?? []).filter(
        (acc) =>
          acc.is_active ||
          acc.id === existingFromId ||
          acc.id === existingToId,
      ),
    [accountsQuery.data?.data, existingFromId, existingToId],
  );

  const groupNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const grp of groupsQuery.data?.data ?? []) {
      map[grp.id] = grp.name;
    }
    return map;
  }, [groupsQuery.data?.data]);

  const fromAccount = activeAccounts.find((a) => a.id === fromAccountId);
  const toAccount = activeAccounts.find((a) => a.id === toAccountId);

  const defaultTransferCategory = useMemo(
    () =>
      findDefaultTransferCategory(
        categoriesQuery.data ?? [],
        user?.data?.id,
        fromAccount,
        toAccount,
      ),
    [categoriesQuery.data, fromAccount, toAccount, user?.data?.id],
  );

  const formatOption = (acc: Account) => {
    const scopeLabel =
      acc.scope === "group"
        ? (groupNameMap[acc.group_id ?? ""] ?? "Grup")
        : "Pribadi";
    return {
      value: acc.id,
      label: `${acc.name} (${scopeLabel})`,
      sublabel: formatMoney(acc.balance ?? 0, acc.currency || "IDR"),
    };
  };

  const fromOptions = activeAccounts.map(formatOption);
  const toOptions = activeAccounts
    .filter((a) => a.id !== fromAccountId)
    .map(formatOption);

  const hasEnoughAccounts = activeAccounts.length >= 2;
  const isLoadingData =
    accountsQuery.isLoading ||
    categoriesQuery.isLoading ||
    (isEditMode && transferDetailQuery.isLoading);
  const detailLoadError =
    isEditMode && transferDetailQuery.isError
      ? getErrorMessage(
          transferDetailQuery.error,
          "Gagal memuat detail transfer. Pastikan Anda memiliki akses ke kedua rekening transfer ini.",
        )
      : null;

  const handleSubmit = async () => {
    if (isMutating || isLoadingData || detailLoadError) return;
    setSubmitError(null);

    const trimmedTitle = title.trim();
    const numericAmount = Number(String(amount).replace(",", "."));

    if (!fromAccountId || !toAccountId || !trimmedTitle || !amount) {
      const msg = "Field wajib diisi";
      setSubmitError(msg);
      toastError(msg);
      return;
    }
    if (fromAccountId === toAccountId) {
      const msg = "Akun asal dan tujuan tidak boleh sama";
      setSubmitError(msg);
      toastError(msg);
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      const msg = "Jumlah harus lebih dari 0";
      setSubmitError(msg);
      toastError(msg);
      return;
    }

    const resolvedCategoryId = isEditMode
      ? (existingCategoryId ?? defaultTransferCategory?.id)
      : defaultTransferCategory?.id;

    const payload: TransferRequest = {
      from_account_id: fromAccountId,
      to_account_id: toAccountId,
      ...(resolvedCategoryId ? { category_id: resolvedCategoryId } : {}),
      title: trimmedTitle,
      total_amount: numericAmount,
      ...(description.trim() ? { description: description.trim() } : {}),
      ...(date ? { date: toIsoDateTime(date) } : {}),
    };

    try {
      if (isEditMode && editTransactionId) {
        await updateTransferMutation.mutateAsync({
          id: editTransactionId,
          payload,
        });
        toastSuccess("Transfer berhasil diperbarui (Transfer Out & In tersinkron)");
      } else {
        await createTransferMutation.mutateAsync(payload);
        const shortAmount = formatShortRupiah(numericAmount);
        emitBuddyReaction({
          type: "transfer",
          tag: "Transfer Berhasil",
          message: `Transfer Rp${shortAmount} antar rekening berhasil dicatat!`,
          burstType: "transfer",
          burstLabel: `Rp${shortAmount}`,
          durationMs: 3600,
        });
        toastSuccess("Transfer berhasil");
      }
      onClose();
      onSuccess?.();
    } catch (e) {
      const msg = getErrorMessage(
        e,
        isEditMode
          ? "Gagal memperbarui transfer."
          : "Gagal melakukan transfer.",
      );
      setSubmitError(msg);
      toastError(msg);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{
        paddingTop: insets.top,
        paddingBottom: Math.max(insets.bottom, 16),
      }}
      className="flex-1 bg-card"
    >
      <View className="flex-row items-start justify-between border-b border-border px-5 py-4">
        <View className="flex-1 pr-3">
          <View className="flex-row items-center gap-2">
            <ArrowRightLeft size={20} color="#059669" />
            <Text className="text-lg font-semibold text-foreground">
              {isEditMode
                ? "Edit Transfer Antar Rekening"
                : "Transfer Antar Rekening"}
            </Text>
          </View>
          <Text className="mt-1 text-xs text-muted-foreground">
            {isEditMode
              ? "Perubahan akan otomatis memperbarui transaksi Transfer Out dan Transfer In secara bersamaan."
              : "Pindahkan saldo antar rekening pribadi maupun grup yang dapat Anda akses."}
          </Text>
        </View>
        <Pressable
          hitSlop={8}
          disabled={isMutating}
          onPress={onClose}
          className="rounded-lg p-1.5"
        >
          <X size={20} color={isDark ? "#a1a1aa" : "#71717a"} />
        </Pressable>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="gap-4 px-5 py-4"
      >
        {isLoadingData ? (
          <View className="gap-4">
            <Skeleton className="h-11 w-full rounded-lg" />
            <Skeleton className="h-11 w-full rounded-lg" />
            <Skeleton className="h-11 w-full rounded-lg" />
            <Skeleton className="h-11 w-full rounded-lg" />
            <Skeleton className="h-24 w-full rounded-lg" />
          </View>
        ) : detailLoadError ? (
          <View className="rounded-lg border border-red-200 bg-red-50 p-3 dark:border-red-900 dark:bg-red-950/30">
            <Text className="text-sm text-red-600 dark:text-red-400">
              {detailLoadError}
            </Text>
            <Button
              variant="outline"
              size="sm"
              label="Coba lagi"
              onPress={() => void transferDetailQuery.refetch()}
              className="mt-2 self-start"
            />
          </View>
        ) : (
          <>
            {!hasEnoughAccounts && (
              <View className="rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950/30">
                <Text className="text-xs text-amber-700 dark:text-amber-300">
                  Minimal diperlukan 2 rekening aktif untuk melakukan transfer.
                </Text>
              </View>
            )}

            <View className="gap-1.5">
              <Text className="text-sm font-medium text-foreground">
                Akun Asal
              </Text>
              <SelectField
                title="Pilih Akun Asal"
                value={fromAccountId}
                options={fromOptions}
                placeholder="Pilih akun asal"
                disabled={isMutating || !hasEnoughAccounts}
                onValueChange={(val) => {
                  setFromAccountId(val);
                  if (val === toAccountId) setToAccountId("");
                  setSubmitError(null);
                }}
              />
            </View>

            <View className="gap-1.5">
              <Text className="text-sm font-medium text-foreground">
                Akun Tujuan
              </Text>
              <SelectField
                title="Pilih Akun Tujuan"
                value={toAccountId}
                options={toOptions}
                placeholder="Pilih akun tujuan"
                disabled={isMutating || !hasEnoughAccounts}
                onValueChange={(val) => {
                  setToAccountId(val);
                  setSubmitError(null);
                }}
              />
            </View>

            <View className="flex-row items-center justify-between gap-3 rounded-lg border border-border/70 bg-muted/40 px-3 py-2.5">
              <View className="min-w-0 flex-1 flex-row items-center gap-2.5">
                <CategoryIcon
                  iconName={defaultTransferCategory?.icon ?? "ArrowRightLeft"}
                  color={defaultTransferCategory?.color ?? "#10B981"}
                  size={16}
                  showBackground={false}
                />
                <Text
                  numberOfLines={1}
                  className="flex-1 text-sm font-medium text-foreground"
                >
                  Kategori: {defaultTransferCategory?.name ?? "Transfer"}
                </Text>
              </View>
              <View className="rounded-full bg-emerald-500/10 px-2 py-0.5">
                <Text className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                  Otomatis
                </Text>
              </View>
            </View>

            <View className="gap-1.5">
              <Text className="text-sm font-medium text-foreground">Judul</Text>
              <Input
                value={title}
                onChangeText={(v) => {
                  setTitle(v);
                  setSubmitError(null);
                }}
                placeholder="cth: Tarikan Tunai / Setor Kas Grup"
                editable={!isMutating}
              />
            </View>

            <View className="gap-1.5">
              <Text className="text-sm font-medium text-foreground">
                Jumlah
              </Text>
              <Input
                value={amount}
                onChangeText={(v) => {
                  setAmount(v);
                  setSubmitError(null);
                }}
                placeholder="500000"
                keyboardType="decimal-pad"
                editable={!isMutating}
              />
            </View>

            <View className="gap-1.5">
              <Text className="text-sm font-medium text-foreground">
                Tanggal (YYYY-MM-DD)
              </Text>
              <Input
                value={date}
                onChangeText={setDate}
                placeholder="2026-01-01"
                editable={!isMutating}
              />
            </View>

            <View className="gap-1.5">
              <Text className="text-sm font-medium text-foreground">
                Deskripsi{" "}
                <Text className="font-normal text-muted-foreground">
                  (opsional)
                </Text>
              </Text>
              <Textarea
                value={description}
                onChangeText={setDescription}
                placeholder="Catatan tambahan untuk transfer ini"
                editable={!isMutating}
              />
            </View>

            {submitError && (
              <View className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 dark:border-red-900 dark:bg-red-950/30">
                <Text className="text-sm text-red-600 dark:text-red-400">
                  {submitError}
                </Text>
              </View>
            )}
          </>
        )}
      </ScrollView>

      <View className="gap-2 border-t border-border px-5 pt-3">
        <Button
          label={
            isMutating
              ? "Memproses..."
              : isEditMode
                ? "Simpan Perubahan"
                : "Kirim Transfer"
          }
          onPress={() => void handleSubmit()}
          disabled={isLoadingData || Boolean(detailLoadError) || !hasEnoughAccounts}
          loading={isMutating}
        />
        <Button
          variant="outline"
          label="Batal"
          onPress={onClose}
          disabled={isMutating}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

export function TransferFormModal(props: TransferFormModalProps) {
  return (
    <Modal
      visible={props.open}
      animationType="slide"
      onRequestClose={props.onClose}
    >
      {props.open && (
        <TransferFormBody
          key={`${props.editTransactionId ?? "create"}-${props.defaultFromAccountId ?? ""}-${props.defaultToAccountId ?? ""}`}
          {...props}
        />
      )}
    </Modal>
  );
}
