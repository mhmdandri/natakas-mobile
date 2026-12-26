import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { ArrowRight, ReceiptText } from "lucide-react-native";
import type { Transaction } from "@/types/transaction";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { Skeleton } from "@/components/ui/Skeleton";
import { usePreferences } from "@/providers/PreferencesProvider";

type RecentTransactionsCardProps = {
  transactions: Transaction[];
  isLoading?: boolean;
};

export function RecentTransactionsCard({
  transactions,
  isLoading = false,
}: RecentTransactionsCardProps) {
  const { isDark } = usePreferences();
  const linkColor = isDark ? "#34d399" : "#059669";

  return (
    <View className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <View className="mb-3 flex-row items-center justify-between gap-3">
        <Text className="text-base font-medium text-foreground">
          Transaksi Terbaru
        </Text>
        <Pressable
          onPress={() => router.push("/(tabs)/transactions")}
          className="flex-row items-center gap-1 active:opacity-70"
        >
          <Text className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
            Lihat Semua
          </Text>
          <ArrowRight size={14} color={linkColor} />
        </Pressable>
      </View>

      {isLoading ? (
        <View key="loading-trx" className="gap-2.5">
          {[0, 1, 2, 3].map((idx) => (
            <View
              key={idx}
              className="flex-row items-center justify-between gap-3 rounded-lg border border-border/80 p-3"
            >
              <View className="flex-row items-center gap-3">
                <Skeleton className="h-10 w-10 rounded-lg" />
                <View className="gap-1.5">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-24" />
                </View>
              </View>
              <Skeleton className="h-4 w-20" />
            </View>
          ))}
        </View>
      ) : transactions.length === 0 ? (
        <View
          key="empty-trx"
          className="items-center justify-center rounded-lg border border-dashed border-border py-10 px-4"
        >
          <ReceiptText
            size={36}
            color={isDark ? "#71717a" : "#a1a1aa"}
            style={{ opacity: 0.5 }}
          />
          <Text className="mt-2 text-sm font-medium text-foreground">
            Belum ada transaksi
          </Text>
          <Text className="mt-1 max-w-xs text-center text-xs text-muted-foreground">
            Tambahkan transaksi pertama kamu untuk mulai memantau pemasukan dan
            pengeluaran.
          </Text>
        </View>
      ) : (
        <View key="list-trx" className="gap-2.5">
          {transactions.map((transaction) => {
            const accountName = transaction.transaction_lines?.[0]?.account_name;
            const categoryName = transaction.category?.name || "Tanpa Kategori";
            const meta = [categoryName, accountName, transaction.date]
              .filter(Boolean)
              .join(" • ");
            const isIncome = transaction.type === "income";

            return (
              <View
                key={transaction.id}
                className="flex-row items-center justify-between gap-3 rounded-lg border border-border/80 p-3"
              >
                <View className="min-w-0 flex-1 flex-row items-center gap-3">
                  <CategoryIcon
                    iconName={transaction.category?.icon}
                    color={transaction.category?.color}
                    size={20}
                    showBackground
                  />
                  <View className="min-w-0 flex-1">
                    <Text
                      numberOfLines={1}
                      className="text-sm font-medium text-foreground"
                    >
                      {transaction.title || transaction.description || "-"}
                    </Text>
                    <Text
                      numberOfLines={1}
                      className="mt-0.5 text-xs text-muted-foreground"
                    >
                      {meta}
                    </Text>
                  </View>
                </View>

                <Text
                  className={`shrink-0 text-sm font-medium ${
                    isIncome
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-red-600 dark:text-red-400"
                  }`}
                >
                  {isIncome ? "+" : "-"} Rp{" "}
                  {Math.abs(transaction.total_amount ?? 0).toLocaleString(
                    "id-ID",
                  )}
                </Text>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}
