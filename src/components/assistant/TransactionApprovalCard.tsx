import { memo, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";
import {
  Calendar,
  CheckCircle2,
  FileText,
  Tag,
  Wallet,
  XCircle,
} from "lucide-react-native";
import { SelectField } from "@/components/ui/SelectModal";
import { useAuth } from "@/providers/AuthProvider";
import { useAssistant } from "@/providers/AssistantProvider";
import { useBuddy } from "@/providers/BuddyProvider";
import { usePreferences } from "@/providers/PreferencesProvider";
import { useToast } from "@/providers/ToastProvider";
import { useUserAccounts } from "@/hooks/useAccountsQuery";
import { useCategories } from "@/hooks/useCategoriesQuery";
import { useCreateTransaction } from "@/hooks/useTransactionsQuery";
import { formatShortRupiah } from "@/lib/buddyEvents";
import { getErrorMessage } from "@/lib/api";
import type {
  ApprovalCardStatus,
  TransactionDraftAction,
} from "@/types/assistant";

type Props = {
  messageId: string;
  draft: TransactionDraftAction;
  status: ApprovalCardStatus;
  cardIndex?: number;
};

function formatRupiahInput(raw: string) {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function TransactionApprovalCardComponent({
  messageId,
  draft,
  status,
  cardIndex = 0,
}: Props) {
  const { user } = useAuth();
  const { isDark } = usePreferences();
  const { updateCardStatus } = useAssistant();
  const { triggerReaction } = useBuddy();
  const { toastError, toastSuccess } = useToast();

  const userId = user?.data?.id;
  const createTx = useCreateTransaction();

  const [title, setTitle] = useState(draft.title);
  const [amount, setAmount] = useState(String(Math.round(draft.amount || 0)));
  const [description, setDescription] = useState(draft.description ?? "");
  const [date, setDate] = useState(draft.date);
  const [categoryId, setCategoryId] = useState(draft.category_id ?? "");
  const [accountId, setAccountId] = useState(draft.account_id ?? "");

  const isLocked = status !== "pending";
  const isIncome = draft.tx_type === "income";
  const mutedColor = isDark ? "#a1a1aa" : "#71717a";

  const accountsQuery = useUserAccounts(userId);
  const activeAccounts = useMemo(
    () => (accountsQuery.data?.data ?? []).filter((a) => a.is_active !== false),
    [accountsQuery.data?.data],
  );

  const selectedAccount = useMemo(
    () => activeAccounts.find((a) => a.id === accountId) ?? null,
    [activeAccounts, accountId],
  );

  const effectiveGroupId =
    selectedAccount?.scope === "group" && selectedAccount.group_id
      ? selectedAccount.group_id
      : !selectedAccount && draft.scope === "group" && draft.group_id
        ? draft.group_id
        : null;
  const isGroup = Boolean(effectiveGroupId);

  const categoriesQuery = useCategories(effectiveGroupId, Boolean(userId));

  const filteredCategories = useMemo(
    () =>
      (categoriesQuery.data ?? [])
        .filter((c) => c.type === draft.tx_type)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [categoriesQuery.data, draft.tx_type],
  );

  const accountOptions = useMemo(
    () =>
      activeAccounts.map((acc) => ({
        value: acc.id,
        label: `${acc.name} (${acc.currency})`,
        sublabel: acc.scope === "group" ? "Rekening Grup" : "Rekening Pribadi",
        badge: acc.scope === "group" ? "Grup" : acc.type,
      })),
    [activeAccounts],
  );

  const categoryOptions = useMemo(
    () =>
      filteredCategories.map((cat) => ({
        value: cat.id,
        label: cat.name,
      })),
    [filteredCategories],
  );

  const parsedAmount = Number(amount);
  const canSubmit =
    !isLocked &&
    !createTx.isPending &&
    title.trim().length > 0 &&
    Number.isFinite(parsedAmount) &&
    parsedAmount > 0 &&
    categoryId.trim().length > 0 &&
    accountId.trim().length > 0 &&
    date.trim().length > 0;

  async function handleApprove() {
    if (!canSubmit) return;
    try {
      const cleanTitle = title.trim();
      const taggedTitle = /\[via\s+nata\]\s*$/i.test(cleanTitle)
        ? cleanTitle
        : `${cleanTitle} [via Nata]`;

      await createTx.mutateAsync({
        category_id: categoryId,
        account_id: accountId,
        type: draft.tx_type,
        title: taggedTitle,
        total_amount: parsedAmount,
        date,
        scope: isGroup ? "group" : "personal",
        ...(isGroup && effectiveGroupId ? { group_id: effectiveGroupId } : {}),
        description: description.trim(),
      });

      updateCardStatus(messageId, "saved", cardIndex);
      toastSuccess("Transaksi berhasil dicatat");

      const shortAmount = formatShortRupiah(parsedAmount);
      triggerReaction({
        type: isIncome ? "income" : "expense",
        tag: isIncome ? "PEMASUKAN MASUK" : "PENGELUARAN TERCATAT",
        message: isIncome
          ? `Yeay! Pemasukan +Rp${shortAmount} sudah dicatat bareng Nata.`
          : `Pengeluaran -Rp${shortAmount} sudah dicatat. Tetap semangat atur arus kas ya!`,
        burstType: isIncome ? "income" : "expense",
        burstLabel: `${isIncome ? "+" : "-"}Rp${shortAmount}`,
        durationMs: 3200,
      });
    } catch (err) {
      toastError(getErrorMessage(err, "Gagal menyimpan transaksi. Coba lagi ya."));
    }
  }

  function handleCancel() {
    if (isLocked || createTx.isPending) return;
    updateCardStatus(messageId, "cancelled", cardIndex);
  }

  return (
    <View className="mt-2.5 rounded-2xl border border-border bg-card p-3.5 shadow-sm">
      <View className="mb-3 flex-row items-center justify-between gap-2">
        <View className="flex-row flex-wrap items-center gap-1.5">
          <View
            className={`rounded-full px-2.5 py-0.5 ${
              isIncome ? "bg-emerald-500/15" : "bg-rose-500/15"
            }`}
          >
            <Text
              className={`text-[11px] font-semibold ${
                isIncome
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-rose-600 dark:text-rose-400"
              }`}
            >
              {isIncome ? "Draf Pemasukan" : "Draf Pengeluaran"}
            </Text>
          </View>
          {isGroup && (
            <View className="rounded-full bg-indigo-500/15 px-2.5 py-0.5">
              <Text className="text-[11px] font-semibold text-indigo-500 dark:text-indigo-400">
                Grup
                {effectiveGroupId === draft.group_id && draft.group_name
                  ? ` · ${draft.group_name}`
                  : ""}
              </Text>
            </View>
          )}
        </View>

        {status === "saved" && (
          <View className="flex-row items-center gap-1">
            <CheckCircle2 size={14} color="#10b981" />
            <Text className="text-[11px] font-medium text-emerald-500">
              Tercatat
            </Text>
          </View>
        )}
        {status === "cancelled" && (
          <View className="flex-row items-center gap-1">
            <XCircle size={14} color={mutedColor} />
            <Text className="text-[11px] font-medium text-muted-foreground">
              Dibatalkan
            </Text>
          </View>
        )}
      </View>

      <View className="gap-2.5">
        <View className="gap-1">
          <Text className="text-[11px] font-medium text-muted-foreground">
            Judul
          </Text>
          <TextInput
            value={title}
            editable={!isLocked}
            onChangeText={setTitle}
            placeholder="Judul transaksi"
            placeholderTextColor={mutedColor}
            className={`rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground ${
              isLocked ? "opacity-60" : ""
            }`}
          />
        </View>

        <View className="gap-1">
          <Text className="text-[11px] font-medium text-muted-foreground">
            Nominal (Rp)
          </Text>
          <TextInput
            value={formatRupiahInput(amount)}
            editable={!isLocked}
            keyboardType="number-pad"
            onChangeText={(v) => setAmount(v.replace(/\D/g, ""))}
            placeholder="0"
            placeholderTextColor={mutedColor}
            className={`rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground ${
              isLocked ? "opacity-60" : ""
            }`}
          />
        </View>

        <View className="gap-1">
          <View className="flex-row items-center gap-1">
            <Tag size={12} color={mutedColor} />
            <Text className="text-[11px] font-medium text-muted-foreground">
              Kategori
            </Text>
          </View>
          <SelectField
            title="Pilih Kategori"
            value={categoryId}
            options={categoryOptions}
            onValueChange={setCategoryId}
            placeholder={
              categoriesQuery.isLoading ? "Memuat kategori..." : "Pilih kategori"
            }
            disabled={isLocked || categoriesQuery.isLoading}
            searchable
          />
        </View>

        <View className="gap-1">
          <View className="flex-row items-center gap-1">
            <Wallet size={12} color={mutedColor} />
            <Text className="text-[11px] font-medium text-muted-foreground">
              Rekening{" "}
              {!accountId && status === "pending" ? (
                <Text className="text-amber-500">*wajib</Text>
              ) : null}
            </Text>
          </View>
          <SelectField
            title="Pilih Rekening"
            value={accountId}
            options={accountOptions}
            onValueChange={setAccountId}
            placeholder={
              accountsQuery.isLoading ? "Memuat rekening..." : "Pilih rekening"
            }
            disabled={isLocked || accountsQuery.isLoading}
            className={
              !accountId && status === "pending"
                ? "border-amber-500/70"
                : undefined
            }
          />
        </View>

        <View className="gap-1">
          <View className="flex-row items-center gap-1">
            <Calendar size={12} color={mutedColor} />
            <Text className="text-[11px] font-medium text-muted-foreground">
              Tanggal (YYYY-MM-DD)
            </Text>
          </View>
          <TextInput
            value={date}
            editable={!isLocked}
            onChangeText={setDate}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={mutedColor}
            className={`rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground ${
              isLocked ? "opacity-60" : ""
            }`}
          />
        </View>

        <View className="gap-1">
          <View className="flex-row items-center gap-1">
            <FileText size={12} color={mutedColor} />
            <Text className="text-[11px] font-medium text-muted-foreground">
              Deskripsi
            </Text>
          </View>
          <TextInput
            value={description}
            editable={!isLocked}
            onChangeText={setDescription}
            placeholder="Catatan tambahan (opsional)"
            placeholderTextColor={mutedColor}
            className={`rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground ${
              isLocked ? "opacity-60" : ""
            }`}
          />
        </View>
      </View>

      {status === "pending" && (
        <View className="mt-3 flex-row items-center justify-end gap-2">
          <Pressable
            onPress={handleCancel}
            disabled={createTx.isPending}
            className="rounded-lg border border-border px-3 py-2 active:bg-muted disabled:opacity-50"
          >
            <Text className="text-xs font-medium text-muted-foreground">
              Batal
            </Text>
          </Pressable>
          <Pressable
            onPress={() => void handleApprove()}
            disabled={!canSubmit}
            className="flex-row items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 active:bg-emerald-700 disabled:opacity-45"
          >
            {createTx.isPending && (
              <ActivityIndicator size="small" color="#ffffff" />
            )}
            <Text className="text-xs font-semibold text-white">
              Setujui &amp; Simpan
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

export const TransactionApprovalCard = memo(TransactionApprovalCardComponent);
