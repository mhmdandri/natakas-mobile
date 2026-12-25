import { Pressable, ScrollView, Text, View } from "react-native";
import {
  ArrowDownRight,
  ArrowUpDown,
  ArrowUpRight,
  Edit,
  Trash2,
} from "lucide-react-native";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  accountTypeStyles,
  buildAccountNumber,
  formatMoney,
} from "@/lib/accountHelpers";
import { useAccountTransactions } from "@/hooks/useTransactionsQuery";
import { usePreferences } from "@/providers/PreferencesProvider";
import type { Account } from "@/types/account";

type AccountCardProps = {
  account: Account;
  isSelected: boolean;
  showBalances: boolean;
  isMutating?: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

export function AccountCard({
  account,
  isSelected,
  showBalances,
  isMutating = false,
  onSelect,
  onEdit,
  onDelete,
}: AccountCardProps) {
  const { isDark } = usePreferences();
  const style = accountTypeStyles[account.type] ?? accountTypeStyles.bank;
  const Icon = style.icon;
  const accountNumber = buildAccountNumber(account);
  const balance = account.balance ?? 0;
  const isActive = Boolean(account.is_active);
  const isDeleteDisabled = !isActive || isMutating;

  // TanStack Query fetches account transactions lazily when expanded
  const txQuery = useAccountTransactions(isActive && isSelected ? account.id : null);
  const transactions = txQuery.data ?? [];
  const transactionCount =
    transactions.length || account.transaction_lines?.length || 0;

  const mutedColor = isDark ? "#a1a1aa" : "#71717a";

  return (
    <Pressable
      onPress={isActive ? onSelect : undefined}
      className={`rounded-xl border border-border bg-card p-4 shadow-sm ${
        !isActive ? "opacity-60" : "active:opacity-95"
      }`}
    >
      <View className="mb-4 flex-row items-start justify-between gap-2">
        <View className="min-w-0 flex-1 flex-row items-center gap-3">
          <View className={`${style.bgClass} shrink-0 rounded-xl p-2.5`}>
            <Icon size={20} color="#ffffff" />
          </View>
          <View className="min-w-0 flex-1">
            <View className="flex-row items-center gap-2">
              <Text
                numberOfLines={1}
                className="shrink text-base font-medium text-foreground"
              >
                {account.name}
              </Text>
              {!isActive && (
                <View className="rounded-full bg-muted px-2 py-0.5">
                  <Text className="text-[11px] text-muted-foreground">
                    Nonaktif
                  </Text>
                </View>
              )}
            </View>
            <Text
              numberOfLines={1}
              className="mt-0.5 text-xs text-muted-foreground"
            >
              {accountNumber}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center gap-1">
          <Pressable
            disabled={isMutating}
            hitSlop={6}
            onPress={(e) => {
              e.stopPropagation();
              onEdit();
            }}
            accessibilityLabel="Edit akun"
            className="rounded-lg p-2 active:bg-muted"
          >
            <Edit size={16} color={mutedColor} />
          </Pressable>
          <Pressable
            disabled={isDeleteDisabled}
            hitSlop={6}
            onPress={(e) => {
              e.stopPropagation();
              if (!isDeleteDisabled) onDelete();
            }}
            accessibilityLabel="Hapus akun"
            className={`rounded-lg p-2 active:bg-red-50 dark:active:bg-red-950/30 ${
              isDeleteDisabled ? "opacity-40" : ""
            }`}
          >
            <Trash2 size={16} color="#dc2626" />
          </Pressable>
        </View>
      </View>

      <View className="mb-3">
        <View className="mb-1 flex-row items-center justify-between">
          <Text className="text-sm text-muted-foreground">Saldo</Text>
          <View className="rounded-full bg-muted px-2 py-0.5">
            <Text className="text-xs text-muted-foreground">
              {account.currency || "IDR"}
            </Text>
          </View>
        </View>
        <Text className="text-xl font-semibold text-foreground">
          {showBalances
            ? formatMoney(balance, account.currency || "IDR")
            : "••••••••"}
        </Text>
      </View>

      <View className="flex-row items-center justify-between rounded-lg bg-gray-50 px-3 py-2 dark:bg-white/5">
        <View className="flex-row items-center gap-2">
          <ArrowUpDown size={15} color={mutedColor} />
          <Text className="text-xs text-muted-foreground">
            {txQuery.isFetched || account.transaction_lines?.length
              ? `${transactionCount} transaksi`
              : "Ketuk untuk lihat transaksi"}
          </Text>
        </View>
        <Text className="text-xs capitalize text-muted-foreground">
          {account.type}
        </Text>
      </View>

      {isActive && isSelected && (
        <View className="mt-4 border-t border-border pt-4">
          <Text className="mb-2 text-sm font-medium text-foreground">
            Transaksi Terbaru
          </Text>

          {txQuery.isLoading ? (
            <View className="gap-2">
              {[0, 1].map((idx) => (
                <View
                  key={idx}
                  className="flex-row items-center justify-between rounded-lg bg-gray-50 p-2 dark:bg-white/5"
                >
                  <View className="flex-row items-center gap-2">
                    <Skeleton className="h-6 w-6 rounded-md" />
                    <View className="gap-1.5">
                      <Skeleton className="h-3 w-24" />
                      <Skeleton className="h-2.5 w-16" />
                    </View>
                  </View>
                  <Skeleton className="h-3 w-16" />
                </View>
              ))}
            </View>
          ) : txQuery.isError ? (
            <Text className="py-4 text-center text-xs text-red-600 dark:text-red-400">
              Gagal memuat transaksi rekening.
            </Text>
          ) : transactions.length > 0 ? (
            <ScrollView
              nestedScrollEnabled
              className="max-h-44"
              contentContainerClassName="gap-2"
            >
              {transactions.map((tx) => {
                const isIncome = tx.type === "income";
                return (
                  <View
                    key={tx.id}
                    className="flex-row items-center justify-between gap-2 rounded-lg bg-gray-50 p-2 dark:bg-white/5"
                  >
                    <View className="min-w-0 flex-1 flex-row items-center gap-2">
                      <View
                        className={`rounded p-1 ${
                          isIncome
                            ? "bg-emerald-100 dark:bg-emerald-950/60"
                            : "bg-red-100 dark:bg-red-950/60"
                        }`}
                      >
                        {isIncome ? (
                          <ArrowDownRight size={14} color="#059669" />
                        ) : (
                          <ArrowUpRight size={14} color="#dc2626" />
                        )}
                      </View>
                      <View className="min-w-0 flex-1">
                        <Text
                          numberOfLines={1}
                          className="text-sm text-foreground"
                        >
                          {tx.title}
                        </Text>
                        <Text className="text-xs text-muted-foreground">
                          {tx.date}
                        </Text>
                      </View>
                    </View>
                    <Text
                      className={`shrink-0 text-xs font-medium ${
                        isIncome
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-red-600 dark:text-red-400"
                      }`}
                    >
                      {isIncome ? "+" : "-"} Rp{" "}
                      {Math.abs(tx.total_amount ?? 0).toLocaleString("id-ID")}
                    </Text>
                  </View>
                );
              })}
            </ScrollView>
          ) : (
            <Text className="py-4 text-center text-xs text-muted-foreground">
              Belum ada transaksi
            </Text>
          )}
        </View>
      )}
    </Pressable>
  );
}
