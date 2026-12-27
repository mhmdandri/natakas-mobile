import { useMemo } from "react";
import { RefreshControl, ScrollView, Text, View } from "react-native";
import { TrendingDown, TrendingUp, Wallet } from "lucide-react-native";
import { TopNavbar } from "@/components/layout/TopNavbar";
import { NataHeaderBuddy } from "@/components/buddy/NataHeaderBuddy";
import { TitleCard } from "@/components/dashboard/TitleCard";
import { MonthlyFinanceChart } from "@/components/charts/MonthlyFinanceChart";
import {
  CategoryExpenseChart,
  toCategoryExpenseChartData,
} from "@/components/charts/CategoryExpenseChart";
import { RecentTransactionsCard } from "@/components/dashboard/RecentTrxCard";
import { AccountOverviewCard } from "@/components/dashboard/AccountOverviewCard";
import { CashflowSummaryCard } from "@/components/dashboard/CashflowSummaryCard";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/providers/AuthProvider";
import { usePreferences } from "@/providers/PreferencesProvider";
import { useDashboardSummary } from "@/hooks/useDashboardQuery";

const EMPTY_CURRENT_MONTH = {
  total_income: 0,
  total_expense: 0,
  net_cashflow: 0,
  transaction_count: 0,
};

export default function DashboardScreen() {
  const { user } = useAuth();
  const { isDark } = usePreferences();
  const summaryQuery = useDashboardSummary(Boolean(user?.data?.id), 6);

  const summary = summaryQuery.data;
  const isLoading = summaryQuery.isLoading && !summary;

  const firstName = user?.userProfile?.firstName || user?.data?.name || "";
  const primaryAccountSummary = summary?.accounts_summary?.[0];
  const totalBalance = primaryAccountSummary?.totalBalance ?? 0;
  const primaryCurrency = primaryAccountSummary?.currency || "IDR";
  const extraCurrencies = Math.max(
    (summary?.accounts_summary?.length ?? 0) - 1,
    0,
  );
  const balanceSubtitle =
    extraCurrencies > 0
      ? `${primaryCurrency} • +${extraCurrencies} mata uang lain`
      : summary?.accounts?.length
        ? `${summary.accounts.length} rekening`
        : "Belum ada rekening";

  const currentMonth = summary?.current_month ?? EMPTY_CURRENT_MONTH;

  const monthlyData = useMemo(
    () =>
      (summary?.monthly_cashflow ?? []).map((item) => ({
        month: item.label,
        income: item.income,
        expense: item.expense,
      })),
    [summary?.monthly_cashflow],
  );

  const categoryExpenses = useMemo(
    () => toCategoryExpenseChartData(summary?.expense_by_category),
    [summary?.expense_by_category],
  );

  const emeraldColor = isDark ? "#34d399" : "#059669";
  const redColor = isDark ? "#f87171" : "#dc2626";

  return (
    <View className="flex-1 bg-background">
      <TopNavbar
        title="Dashboard"
        description={
          firstName
            ? `Selamat datang kembali, ${firstName}!`
            : "Kelola keuanganmu dengan lebih mudah"
        }
        centerNode={<NataHeaderBuddy />}
      />

      <ScrollView
        contentContainerClassName="gap-4 p-4 pb-24"
        refreshControl={
          <RefreshControl
            refreshing={summaryQuery.isRefetching}
            onRefresh={() => void summaryQuery.refetch()}
            tintColor="#059669"
          />
        }
      >
        {summaryQuery.isError && !isLoading && (
          <View className="flex-row items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-500/30 dark:bg-red-500/10">
            <Text className="flex-1 text-sm text-red-700 dark:text-red-300">
              Gagal memuat ringkasan dashboard
            </Text>
            <Button
              variant="outline"
              size="sm"
              label="Coba lagi"
              onPress={() => void summaryQuery.refetch()}
            />
          </View>
        )}

        {/* Balance Cards (1-col stack matching mobile web DashboardPage) */}
        <View className="gap-4">
          <TitleCard
            title="Saldo Total"
            total={totalBalance}
            icon={<Wallet size={20} color="#ffffff" style={{ opacity: 0.8 }} />}
            variant="primary"
            currency={primaryCurrency}
            subtitle={balanceSubtitle}
            isLoading={isLoading}
          />
          <TitleCard
            title="Pemasukan"
            total={currentMonth.total_income}
            icon={<TrendingUp size={20} color={emeraldColor} />}
            variant="income"
            currency={primaryCurrency}
            isLoading={isLoading}
          />
          <TitleCard
            title="Pengeluaran"
            total={currentMonth.total_expense}
            icon={<TrendingDown size={20} color={redColor} />}
            variant="expense"
            currency={primaryCurrency}
            isLoading={isLoading}
          />
        </View>

        {/* Charts */}
        <MonthlyFinanceChart
          data={monthlyData}
          currency={primaryCurrency}
          isLoading={isLoading}
        />

        <CategoryExpenseChart
          data={categoryExpenses}
          currency={primaryCurrency}
          isLoading={isLoading}
        />

        {/* Recent Transactions + Accounts + Cashflow Summary */}
        <RecentTransactionsCard
          transactions={summary?.recent_transactions ?? []}
          isLoading={isLoading}
        />

        <AccountOverviewCard
          accounts={summary?.accounts ?? []}
          isLoading={isLoading}
        />

        <CashflowSummaryCard
          currentMonth={currentMonth}
          topCategory={summary?.expense_by_category?.[0]}
          currency={primaryCurrency}
          isLoading={isLoading}
        />
      </ScrollView>
    </View>
  );
}
