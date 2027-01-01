import { memo, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";
import {
  ArrowRightLeft,
  Calendar,
  CheckCircle2,
  FileText,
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
import { useCreateTransfer } from "@/hooks/useTransactionsQuery";
import { formatShortRupiah } from "@/lib/buddyEvents";
import { getErrorMessage } from "@/lib/api";
import type {
  ApprovalCardStatus,
  TransferDraftAction,
} from "@/types/assistant";

type Props = {
  messageId: string;
  draft: TransferDraftAction;
  status: ApprovalCardStatus;
  cardIndex?: number;
};

function formatRupiahInput(raw: string) {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function TransferApprovalCardComponent({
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
  const createTransfer = useCreateTransfer();

  const [title, setTitle] = useState(draft.title || "Transfer Antar Rekening");
  const [amount, setAmount] = useState(String(Math.round(draft.amount || 0)));
  const [description, setDescription] = useState(draft.description ?? "");
  const [date, setDate] = useState(draft.date);
  const [fromAccountId, setFromAccountId] = useState(
    draft.from_account_id ?? "",
  );
  const [toAccountId, setToAccountId] = useState(draft.to_account_id ?? "");

  const isLocked = status !== "pending";
  const mutedColor = isDark ? "#a1a1aa" : "#71717a";

  const accountsQuery = useUserAccounts(userId);
  const activeAccounts = useMemo(
    () => (accountsQuery.data?.data ?? []).filter((a) => a.is_active !== false),
    [accountsQuery.data?.data],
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

  const parsedAmount = Number(amount);
  const sameAccount =
    fromAccountId.trim().length > 0 && fromAccountId === toAccountId;
  const canSubmit =
    !isLocked &&
    !createTransfer.isPending &&
    title.trim().length > 0 &&
    Number.isFinite(parsedAmount) &&
    parsedAmount > 0 &&
    fromAccountId.trim().length > 0 &&
    toAccountId.trim().length > 0 &&
    !sameAccount &&
    date.trim().length > 0;

  async function handleApprove() {
    if (!canSubmit) return;
    try {
      const cleanTitle = title.trim();
      const taggedTitle = /\[via\s+nata\]\s*$/i.test(cleanTitle)
        ? cleanTitle
        : `${cleanTitle} [via Nata]`;

      const todayStr = getTodayIso();
      const transferDatePayload =
        date && date !== todayStr
          ? { date: new Date(`${date}T12:00:00+07:00`).toISOString() }
          : {};

      await createTransfer.mutateAsync({
        from_account_id: fromAccountId,
        to_account_id: toAccountId,
        title: taggedTitle,
        total_amount: parsedAmount,
        ...(description.trim() ? { description: description.trim() } : {}),
        ...transferDatePayload,
      });

      updateCardStatus(messageId, "saved", cardIndex);
      toastSuccess("Transfer berhasil dicatat");

      const shortAmount = formatShortRupiah(parsedAmount);
      triggerReaction({
        type: "transfer",
        tag: "TRANSFER TERCATAT",
        message: `Saldo Rp${shortAmount} sudah dipindahkan bareng Nata.`,
        burstType: "transfer",
        burstLabel: `Rp${shortAmount}`,
        durationMs: 3200,
      });
    } catch (err) {
      toastError(getErrorMessage(err, "Gagal mencatat transfer. Coba lagi ya."));
    }
  }

  function handleCancel() {
    if (isLocked || createTransfer.isPending) return;
    updateCardStatus(messageId, "cancelled", cardIndex);
  }

  return (
    <View className="mt-2.5 rounded-2xl border border-border bg-card p-3.5 shadow-sm">
      <View className="mb-3 flex-row items-center justify-between gap-2">
        <View className="flex-row items-center gap-1 rounded-full bg-sky-500/15 px-2.5 py-0.5">
          <ArrowRightLeft size={12} color="#38bdf8" />
          <Text className="text-[11px] font-semibold text-sky-600 dark:text-sky-400">
            Draf Transfer
          </Text>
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
            placeholder="Transfer Antar Rekening"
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
            <Wallet size={12} color={mutedColor} />
            <Text className="text-[11px] font-medium text-muted-foreground">
              Rekening Asal{" "}
              {!fromAccountId && status === "pending" ? (
                <Text className="text-amber-500">*wajib</Text>
              ) : null}
            </Text>
          </View>
          <SelectField
            title="Pilih Rekening Asal"
            value={fromAccountId}
            options={accountOptions}
            onValueChange={setFromAccountId}
            placeholder={
              accountsQuery.isLoading
                ? "Memuat rekening..."
                : "Pilih rekening asal"
            }
            disabled={isLocked || accountsQuery.isLoading}
            className={
              !fromAccountId && status === "pending"
                ? "border-amber-500/70"
                : undefined
            }
          />
        </View>

        <View className="gap-1">
          <View className="flex-row items-center gap-1">
            <Wallet size={12} color={mutedColor} />
            <Text className="text-[11px] font-medium text-muted-foreground">
              Rekening Tujuan{" "}
              {!toAccountId && status === "pending" ? (
                <Text className="text-amber-500">*wajib</Text>
              ) : null}
            </Text>
          </View>
          <SelectField
            title="Pilih Rekening Tujuan"
            value={toAccountId}
            options={accountOptions}
            onValueChange={setToAccountId}
            placeholder={
              accountsQuery.isLoading
                ? "Memuat rekening..."
                : "Pilih rekening tujuan"
            }
            disabled={isLocked || accountsQuery.isLoading}
            className={
              (!toAccountId || sameAccount) && status === "pending"
                ? "border-amber-500/70"
                : undefined
            }
          />
        </View>

        {sameAccount && status === "pending" && (
          <Text className="text-[11px] text-amber-500">
            Rekening asal dan tujuan tidak boleh sama.
          </Text>
        )}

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
            disabled={createTransfer.isPending}
            className="rounded-lg border border-border px-3 py-2 active:bg-muted disabled:opacity-50"
          >
            <Text className="text-xs font-medium text-muted-foreground">
              Batal
            </Text>
          </Pressable>
          <Pressable
            onPress={() => void handleApprove()}
            disabled={!canSubmit}
            className="flex-row items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-2 active:bg-sky-700 disabled:opacity-45"
          >
            {createTransfer.isPending && (
              <ActivityIndicator size="small" color="#ffffff" />
            )}
            <Text className="text-xs font-semibold text-white">
              Setujui &amp; Transfer
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

export const TransferApprovalCard = memo(TransferApprovalCardComponent);
