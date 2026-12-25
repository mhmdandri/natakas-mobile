import { Text, View } from "react-native";
import { ArrowUpDown, TrendingDown, TrendingUp } from "lucide-react-native";
import { formatMoney } from "@/lib/accountHelpers";
import { Skeleton } from "@/components/ui/Skeleton";
import { usePreferences } from "@/providers/PreferencesProvider";
import type {
  CategoryExpensePoint,
  CurrentMonthSummary,
} from "@/types/dashboard";

type CashflowSummaryCardProps = {
  currentMonth: CurrentMonthSummary;
  topCategory?: CategoryExpensePoint;
  currency?: string;
  isLoading?: boolean;
};

export function CashflowSummaryCard({
  currentMonth,
  topCategory,
  currency = "IDR",
  isLoading = false,
}: CashflowSummaryCardProps) {
  const { isDark } = usePreferences();
  const isPositive = currentMonth.net_cashflow >= 0;

  return (
    <View className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <Text className="mb-3 text-base font-medium text-foreground">
        Ringkasan Bulan Ini
      </Text>

      {isLoading ? (
        <View className="gap-3">
          <Skeleton className="h-12 w-full rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </View>
      ) : (
        <View className="gap-3">
          <View className="flex-row items-center justify-between rounded-lg bg-muted/50 p-3">
            <View className="flex-row items-center gap-2">
              {isPositive ? (
                <TrendingUp size={16} color={isDark ? "#34d399" : "#059669"} />
              ) : (
                <TrendingDown size={16} color={isDark ? "#f87171" : "#dc2626"} />
              )}
              <Text className="text-sm text-muted-foreground">
                Arus Kas Bersih
              </Text>
            </View>
            <Text
              className={`text-sm font-semibold ${
                isPositive
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-red-600 dark:text-red-400"
              }`}
            >
              {isPositive ? "+" : "-"}
              {formatMoney(Math.abs(currentMonth.net_cashflow), currency)}
            </Text>
          </View>

          <View className="flex-row items-center justify-between rounded-lg border border-border/70 p-3">
            <View className="flex-row items-center gap-2">
              <ArrowUpDown size={16} color={isDark ? "#a1a1aa" : "#71717a"} />
              <Text className="text-sm text-muted-foreground">
                Total Transaksi
              </Text>
            </View>
            <Text className="text-sm font-medium text-foreground">
              {currentMonth.transaction_count} transaksi
            </Text>
          </View>

          <View className="flex-row items-center justify-between gap-2 rounded-lg border border-border/70 p-3">
            <Text className="text-sm text-muted-foreground">
              Pengeluaran Terbesar
            </Text>
            {topCategory ? (
              <Text
                numberOfLines={1}
                className="flex-1 text-right text-sm font-medium text-foreground"
              >
                {topCategory.name} ({formatMoney(topCategory.amount, currency)})
              </Text>
            ) : (
              <Text className="text-xs text-muted-foreground">Belum ada</Text>
            )}
          </View>
        </View>
      )}
    </View>
  );
}
