import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Switch,
  Text,
  View,
} from "react-native";
import { CheckCircle2, X } from "lucide-react-native";
import { SelectField } from "@/components/ui/SelectModal";
import { useAuth } from "@/providers/AuthProvider";
import { usePreferences } from "@/providers/PreferencesProvider";
import { useToast } from "@/providers/ToastProvider";
import { useUserAccounts } from "@/hooks/useAccountsQuery";
import { useCategories } from "@/hooks/useCategoriesQuery";
import { useSettleSplitBillShare } from "@/hooks/useSplitBillsQuery";
import { getErrorMessage } from "@/lib/api";
import type { SplitBill, SplitBillShare } from "@/types/splitBill";

type SettleShareModalProps = {
  open: boolean;
  bill: SplitBill | null;
  share: SplitBillShare | null;
  onClose: () => void;
  onSettled?: (updated: SplitBill) => void;
};

function SettleShareBody({
  bill,
  share,
  onClose,
  onSettled,
}: {
  bill: SplitBill;
  share: SplitBillShare;
  onClose: () => void;
  onSettled?: (updated: SplitBill) => void;
}) {
  const { user } = useAuth();
  const { isDark } = usePreferences();
  const { toastError, toastSuccess } = useToast();

  const userId = user?.data?.id;
  const settleMutation = useSettleSplitBillShare();
  const accountsQuery = useUserAccounts(userId);
  const categoriesQuery = useCategories(null, Boolean(userId));

  const personalAccounts = useMemo(
    () =>
      (accountsQuery.data?.data ?? []).filter(
        (a) => a.is_active !== false && a.scope !== "group",
      ),
    [accountsQuery.data?.data],
  );

  const incomeCategories = useMemo(
    () =>
      (categoriesQuery.data ?? [])
        .filter((c) => c.type === "income")
        .sort((a, b) => a.name.localeCompare(b.name)),
    [categoriesQuery.data],
  );

  const defaultCategoryId = useMemo(() => {
    const splitBillCat = incomeCategories.find(
      (c) => c.name.toLowerCase() === "split bill",
    );
    return splitBillCat?.id ?? incomeCategories[0]?.id ?? "";
  }, [incomeCategories]);

  const [recordIncome, setRecordIncome] = useState(false);
  const [accountId, setAccountId] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState("");

  const effectiveCategoryId = selectedCategoryId || defaultCategoryId;
  const mutedColor = isDark ? "#a1a1aa" : "#71717a";

  async function handleConfirm() {
    if (settleMutation.isPending) return;
    if (recordIncome && (!accountId || !effectiveCategoryId)) {
      toastError("Pilih rekening dan kategori untuk mencatat pelunasan");
      return;
    }

    try {
      const res = await settleMutation.mutateAsync({
        shareId: share.id,
        payload: {
          record_income: recordIncome,
          ...(recordIncome
            ? { account_id: accountId, category_id: effectiveCategoryId }
            : {}),
        },
      });
      toastSuccess(`${share.display_name} ditandai lunas`);
      onSettled?.(res.data);
      onClose();
    } catch (err) {
      toastError(getErrorMessage(err, "Gagal menandai lunas"));
    }
  }

  return (
    <View className="w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-2xl">
      <View className="mb-3 flex-row items-center justify-between">
        <Text className="text-base font-semibold text-foreground">
          Tandai Lunas
        </Text>
        <Pressable
          hitSlop={8}
          disabled={settleMutation.isPending}
          onPress={onClose}
          className="rounded-lg p-1"
        >
          <X size={16} color={mutedColor} />
        </Pressable>
      </View>

      <Text className="mb-4 text-xs leading-relaxed text-muted-foreground">
        Konfirmasi pelunasan dari{" "}
        <Text className="font-semibold text-foreground">
          {share.display_name}
        </Text>{" "}
        sebesar{" "}
        <Text className="font-semibold text-emerald-600 dark:text-emerald-400">
          Rp {Math.round(share.amount_owed).toLocaleString("id-ID")}
        </Text>{" "}
        untuk{" "}
        <Text className="font-semibold text-foreground">{bill.title}</Text>.
      </Text>

      <View className="gap-2.5 rounded-xl border border-border bg-background/60 p-3">
        <View className="flex-row items-center justify-between gap-2">
          <Text className="flex-1 text-xs font-medium text-foreground">
            Catat sebagai pemasukan pelunasan di rekening saya
          </Text>
          <Switch
            value={recordIncome}
            onValueChange={setRecordIncome}
            trackColor={{ false: "#d4d4d8", true: "#059669" }}
            thumbColor="#ffffff"
          />
        </View>

        {recordIncome && (
          <View className="gap-2">
            <SelectField
              title="Pilih Rekening"
              value={accountId}
              onValueChange={setAccountId}
              placeholder="Pilih rekening"
              options={personalAccounts.map((a) => ({
                value: a.id,
                label: `${a.name} (${a.currency})`,
              }))}
            />
            <SelectField
              title="Pilih Kategori Pemasukan"
              value={effectiveCategoryId}
              onValueChange={setSelectedCategoryId}
              placeholder="Pilih kategori"
              searchable
              options={incomeCategories.map((c) => ({
                value: c.id,
                label: c.name,
              }))}
            />
          </View>
        )}
      </View>

      <View className="mt-4 flex-row justify-end gap-2">
        <Pressable
          onPress={onClose}
          disabled={settleMutation.isPending}
          className="rounded-lg border border-border px-3.5 py-2 active:bg-muted"
        >
          <Text className="text-xs font-medium text-muted-foreground">
            Batal
          </Text>
        </Pressable>
        <Pressable
          onPress={() => void handleConfirm()}
          disabled={settleMutation.isPending}
          className="flex-row items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 active:bg-emerald-700 disabled:opacity-50"
        >
          {settleMutation.isPending ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <CheckCircle2 size={14} color="#ffffff" />
          )}
          <Text className="text-xs font-semibold text-white">
            Konfirmasi Lunas
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

export function SettleShareModal({
  open,
  bill,
  share,
  onClose,
  onSettled,
}: SettleShareModalProps) {
  return (
    <Modal
      visible={open && Boolean(bill && share)}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1 items-center justify-center bg-black/55 px-5"
      >
        {open && bill && share && (
          <SettleShareBody
            key={share.id}
            bill={bill}
            share={share}
            onClose={onClose}
            onSettled={onSettled}
          />
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
}
