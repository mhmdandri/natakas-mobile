import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import {
  ArrowRight,
  ArrowUpDown,
  ChevronRight,
  CreditCard,
  PiggyBank,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react-native";
import { TitleCard } from "@/components/dashboard/TitleCard";
import { MonthlyFinanceChart } from "@/components/charts/MonthlyFinanceChart";
import {
  CategoryExpenseChart,
  type CategoryExpenseChartItem,
} from "@/components/charts/CategoryExpenseChart";
import { CategoryTransactionsDialog } from "./CategoryTransactionsDialog";
import { TransactionSheet } from "@/components/transactions/TransactionSheet";
import { DialogDelete } from "@/components/ui/DialogDelete";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { Badge } from "@/components/ui/Badge";
import { accountTypeStyles, formatMoney } from "@/lib/accountHelpers";
import { resolveCategoryColor } from "@/lib/categoryColor";
import { useDeleteTransaction } from "@/hooks/useTransactionsQuery";
import { usePreferences } from "@/providers/PreferencesProvider";
import { useToast } from "@/providers/ToastProvider";
import { getErrorMessage } from "@/lib/api";
import type { AccountType } from "@/types/account";
import type {
  CategoryBreakdownItem,
  GroupReport,
  PersonalReport,
} from "@/types/report";
import type { Transaction } from "@/types/transaction";

const NIL_UUID = "00000000-0000-0000-0000-000000000000";

const ROLE_LABELS: Record<string, string> = {
  owner: "Owner",
  admin: "Admin",
  member: "Member",
};

function toPieData(
  items: CategoryBreakdownItem[],
  maxItems = 5,
): CategoryExpenseChartItem[] {
  if (items.length <= maxItems) {
    return items.map((item) => ({
      name: item.name,
      value: item.amount,
      color: item.color || "#6b7280",
      icon: item.icon || "Circle",
    }));
  }
  const top: CategoryExpenseChartItem[] = items
    .slice(0, maxItems)
    .map((item) => ({
      name: item.name,
      value: item.amount,
      color: item.color || "#6b7280",
      icon: item.icon || "Circle",
    }));
  const otherTotal = items
    .slice(maxItems)
    .reduce((sum, item) => sum + item.amount, 0);
  if (otherTotal > 0) {
    top.push({
      name: "Lainnya",
      value: otherTotal,
      color: "#6b7280",
      icon: "MoreHorizontal",
      children: items.slice(maxItems).map((item) => ({
        name: item.name,
        value: item.amount,
        color: item.color || "#6b7280",
        icon: item.icon || "Circle",
      })),
    });
  }
  return top;
}

type ReportBreakdownSectionProps = {
  report: PersonalReport | GroupReport;
  periodLabel: string;
  isGroupReport?: boolean;
  groupId?: string;
  isRefreshing?: boolean;
};

export function ReportBreakdownSection({
  report,
  periodLabel,
  isGroupReport = false,
  groupId,
  isRefreshing = false,
}: ReportBreakdownSectionProps) {
  const { isDark } = usePreferences();
  const { toastError, toastSuccess } = useToast();
  const deleteTx = useDeleteTransaction();

  const [categoryTab, setCategoryTab] = useState<"expense" | "income">(
    "expense",
  );
  const [selectedCategoryKey, setSelectedCategoryKey] = useState<{
    categoryId: string;
    type: "expense" | "income";
  } | null>(null);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [deletingTx, setDeletingTx] = useState<Transaction | null>(null);

  const { summary } = report;
  const currency = summary.currency || "IDR";
  const isNetPositive = summary.net_cashflow >= 0;
  const isGroupAdmin =
    isGroupReport &&
    "role" in report &&
    (report.role === "owner" || report.role === "admin");

  const monthlyData = useMemo(
    () =>
      (report.monthly_trend ?? []).map((p) => ({
        month: p.label,
        income: p.income,
        expense: p.expense,
      })),
    [report.monthly_trend],
  );

  const expensePieData = useMemo(
    () => toPieData(report.expense_by_category ?? []),
    [report.expense_by_category],
  );

  const activeCategories =
    categoryTab === "expense"
      ? (report.expense_by_category ?? [])
      : (report.income_by_category ?? []);

  const memberBreakdown = useMemo(
    () => ("member_breakdown" in report ? (report.member_breakdown ?? []) : []),
    [report],
  );

  const memberNameById = useMemo(() => {
    if (!isGroupReport || memberBreakdown.length === 0) return undefined;
    return new Map(memberBreakdown.map((m) => [m.user_id, m.name]));
  }, [isGroupReport, memberBreakdown]);

  const selectedCategory = useMemo(() => {
    if (!selectedCategoryKey) return null;
    const list =
      selectedCategoryKey.type === "expense"
        ? report.expense_by_category
        : report.income_by_category;
    return (
      list.find((item) => item.category_id === selectedCategoryKey.categoryId) ??
      null
    );
  }, [
    report.expense_by_category,
    report.income_by_category,
    selectedCategoryKey,
  ]);

  const selectedCategoryTransactions = useMemo(() => {
    if (!selectedCategory) return [];
    return (report.transactions ?? []).filter((tx) => {
      if (tx.is_transfer || tx.type !== selectedCategory.type) return false;
      const effId =
        tx.category_id && tx.category_id !== NIL_UUID
          ? tx.category_id
          : tx.category?.id || NIL_UUID;
      return effId === selectedCategory.category_id;
    });
  }, [report.transactions, selectedCategory]);

  const handleConfirmDelete = async () => {
    if (!deletingTx || deleteTx.isPending) return;
    try {
      await deleteTx.mutateAsync(deletingTx.id);
      setDeletingTx(null);
      toastSuccess("Transaksi berhasil dihapus");
    } catch (e) {
      toastError(getErrorMessage(e, "Gagal menghapus transaksi."));
    }
  };

  const emeraldColor = isDark ? "#34d399" : "#059669";
  const redColor = isDark ? "#f87171" : "#dc2626";
  const mutedColor = isDark ? "#a1a1aa" : "#71717a";

  return (
    <View className="gap-4">
      <CategoryTransactionsDialog
        open={Boolean(selectedCategory) && !editingTx && !deletingTx}
        onClose={() => setSelectedCategoryKey(null)}
        category={selectedCategory}
        transactions={selectedCategoryTransactions}
        currency={currency}
        periodLabel={periodLabel}
        memberNameById={memberNameById}
        onNavigateDetail={() => {
          setSelectedCategoryKey(null);
          if (groupId) {
            router.push({ pathname: "/groups/[id]", params: { id: groupId } });
          } else {
            router.push("/(tabs)/transactions");
          }
        }}
        onEdit={(tx) => setEditingTx(tx)}
        onDelete={(tx) => setDeletingTx(tx)}
        isActionDisabled={isRefreshing || deleteTx.isPending}
      />

      <TransactionSheet
        open={Boolean(editingTx)}
        mode="edit"
        transaction={editingTx}
        isGroupAdmin={isGroupAdmin}
        onClose={() => setEditingTx(null)}
      />

      <DialogDelete
        open={Boolean(deletingTx)}
        title="Hapus Transaksi"
        description={
          deletingTx
            ? `Apakah Anda yakin ingin menghapus transaksi "${
                deletingTx.title || deletingTx.description || "ini"
              }"? Tindakan ini tidak dapat dibatalkan.`
            : undefined
        }
        onClose={() => {
          if (!deleteTx.isPending) setDeletingTx(null);
        }}
        onDelete={() => void handleConfirmDelete()}
        isLoading={deleteTx.isPending}
      />

      {/* KPI Summary Cards (2-col mobile grid matching web ReportBreakdownSection) */}
      <View className="gap-3">
        <TitleCard
          title={isGroupReport ? "Saldo Rekening Grup" : "Saldo Pribadi"}
          total={summary.total_balance}
          icon={<Wallet size={18} color="#ffffff" style={{ opacity: 0.85 }} />}
          variant="primary"
          currency={currency}
          subtitle={`${summary.account_count} rekening`}
          compactMobile
        />

        <View className="flex-row gap-3">
          <TitleCard
            title="Total Pemasukan"
            total={summary.total_income}
            icon={<TrendingUp size={18} color={emeraldColor} />}
            variant="income"
            currency={currency}
            subtitle={periodLabel}
            compactMobile
            className="flex-1"
          />
          <TitleCard
            title="Total Pengeluaran"
            total={summary.total_expense}
            icon={<TrendingDown size={18} color={redColor} />}
            variant="expense"
            currency={currency}
            subtitle={periodLabel}
            compactMobile
            className="flex-1"
          />
        </View>

        <View className="rounded-xl border border-border bg-card p-3.5 shadow-sm">
          <View className="mb-1.5 flex-row items-center justify-between gap-1.5">
            <Text className="text-xs text-muted-foreground">
              Arus Kas Bersih
            </Text>
            <PiggyBank
              size={18}
              color={isNetPositive ? emeraldColor : redColor}
            />
          </View>
          <Text
            numberOfLines={1}
            className={`text-lg font-semibold ${
              isNetPositive
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-red-600 dark:text-red-400"
            }`}
          >
            {isNetPositive ? "+" : "-"}
            {formatMoney(Math.abs(summary.net_cashflow), currency)}
          </Text>
          <Text className="mt-1 text-xs text-muted-foreground">
            {summary.total_income > 0
              ? `Rasio tabungan ${summary.saving_rate}% • ${summary.transaction_count} transaksi`
              : `${summary.transaction_count} transaksi`}
          </Text>
        </View>
      </View>

      {/* Charts */}
      <MonthlyFinanceChart
        data={monthlyData}
        title={
          isGroupReport
            ? "Tren Arus Kas Grup (6 Bulan)"
            : "Tren Arus Kas Pribadi (6 Bulan)"
        }
        currency={currency}
      />

      <CategoryExpenseChart
        data={expensePieData}
        title={
          isGroupReport
            ? "Distribusi Pengeluaran Grup"
            : "Distribusi Pengeluaran Pribadi"
        }
        currency={currency}
        emptyTitle="Belum ada pengeluaran pada periode ini"
        emptyDescription="Proporsi kategori pengeluaran akan muncul otomatis saat ada transaksi."
      />

      {/* Category Breakdown */}
      <View className="rounded-xl border border-border bg-card p-4 shadow-sm">
        <Text className="mb-3 text-base font-semibold text-foreground">
          Rincian per Kategori
        </Text>

        <View className="mb-3 flex-row gap-1 rounded-lg bg-muted/60 p-1">
          <Pressable
            onPress={() => setCategoryTab("expense")}
            className={`flex-1 items-center rounded-md py-2 ${
              categoryTab === "expense" ? "bg-emerald-600" : ""
            }`}
          >
            <Text
              className={`text-xs font-medium ${
                categoryTab === "expense"
                  ? "text-white"
                  : "text-muted-foreground"
              }`}
            >
              Pengeluaran ({report.expense_by_category.length})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setCategoryTab("income")}
            className={`flex-1 items-center rounded-md py-2 ${
              categoryTab === "income" ? "bg-emerald-600" : ""
            }`}
          >
            <Text
              className={`text-xs font-medium ${
                categoryTab === "income"
                  ? "text-white"
                  : "text-muted-foreground"
              }`}
            >
              Pemasukan ({report.income_by_category.length})
            </Text>
          </Pressable>
        </View>

        {activeCategories.length === 0 ? (
          <View
            key="empty-categories"
            className="rounded-xl border border-dashed border-border py-8 px-4"
          >
            <Text className="text-center text-sm text-muted-foreground">
              Belum ada{" "}
              {categoryTab === "expense" ? "pengeluaran" : "pemasukan"} pada
              periode {periodLabel}
            </Text>
          </View>
        ) : (
          <View key="list-categories" className="gap-2.5">
            {activeCategories.map((cat) => {
              const barColor = resolveCategoryColor(
                cat.color || "#10b981",
                isDark ? "dark" : "light",
              );
              return (
                <Pressable
                  key={cat.category_id}
                  onPress={() =>
                    setSelectedCategoryKey({
                      categoryId: cat.category_id,
                      type: cat.type,
                    })
                  }
                  className="gap-2 rounded-xl border border-border/70 p-3 active:bg-muted/40"
                >
                  <View className="flex-row items-center justify-between gap-2">
                    <View className="min-w-0 flex-1 flex-row items-center gap-2.5">
                      <CategoryIcon
                        iconName={cat.icon}
                        color={cat.color}
                        size={18}
                        showBackground
                      />
                      <View className="min-w-0 flex-1">
                        <Text
                          numberOfLines={1}
                          className="text-sm font-medium text-foreground"
                        >
                          {cat.name}
                        </Text>
                        <Text className="text-xs text-muted-foreground">
                          {cat.transaction_count} transaksi • {cat.percentage}%
                        </Text>
                      </View>
                    </View>
                    <View className="flex-row items-center gap-1">
                      <Text
                        className={`text-sm font-semibold ${
                          categoryTab === "income"
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-red-600 dark:text-red-400"
                        }`}
                      >
                        {formatMoney(cat.amount, currency)}
                      </Text>
                      <ChevronRight size={15} color={mutedColor} />
                    </View>
                  </View>

                  <View className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <View
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(Math.max(cat.percentage, 2), 100)}%`,
                        backgroundColor: barColor,
                      }}
                    />
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>

      {/* Account Summary */}
      <View className="rounded-xl border border-border bg-card p-4 shadow-sm">
        <View className="mb-3 flex-row items-center gap-2">
          <CreditCard size={16} color="#059669" />
          <Text className="text-base font-semibold text-foreground">
            {isGroupReport ? "Ringkasan Rekening Grup" : "Ringkasan Rekening"}
          </Text>
        </View>

        {report.accounts.length === 0 ? (
          <View
            key="empty-accounts"
            className="rounded-xl border border-dashed border-border py-8 px-4"
          >
            <Text className="text-center text-sm text-muted-foreground">
              Belum ada rekening terdaftar
            </Text>
          </View>
        ) : (
          <View key="list-accounts" className="gap-2.5">
            {report.accounts.map((acc) => {
              const style =
                accountTypeStyles[acc.type as AccountType] ??
                accountTypeStyles.bank;
              const Icon = style.icon;
              return (
                <View
                  key={acc.id}
                  className="rounded-xl border border-border/70 p-3"
                >
                  <View className="flex-row items-center justify-between gap-2">
                    <View className="min-w-0 flex-1 flex-row items-center gap-2.5">
                      <View className={`${style.bgClass} rounded-lg p-2`}>
                        <Icon size={16} color="#ffffff" />
                      </View>
                      <View className="min-w-0 flex-1">
                        <Text
                          numberOfLines={1}
                          className="text-sm font-medium text-foreground"
                        >
                          {acc.name}
                        </Text>
                        <Text className="text-xs uppercase text-muted-foreground">
                          {acc.type}
                        </Text>
                      </View>
                    </View>
                    <Text className="text-sm font-semibold text-foreground">
                      {formatMoney(acc.balance, acc.currency)}
                    </Text>
                  </View>

                  <View className="mt-2.5 flex-row gap-2 border-t border-border/60 pt-2">
                    <View className="flex-1 flex-row items-center justify-between rounded-md bg-emerald-500/5 px-2 py-1">
                      <Text className="text-xs text-muted-foreground">
                        Masuk
                      </Text>
                      <Text className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                        +{formatMoney(acc.income, acc.currency)}
                      </Text>
                    </View>
                    <View className="flex-1 flex-row items-center justify-between rounded-md bg-red-500/5 px-2 py-1">
                      <Text className="text-xs text-muted-foreground">
                        Keluar
                      </Text>
                      <Text className="text-xs font-medium text-red-600 dark:text-red-400">
                        -{formatMoney(acc.expense, acc.currency)}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>

      {/* Group Member Breakdown */}
      {isGroupReport && memberBreakdown.length > 0 && (
        <View className="rounded-xl border border-border bg-card p-4 shadow-sm">
          <View className="mb-3 flex-row items-center gap-2">
            <Users size={16} color="#059669" />
            <Text className="text-base font-semibold text-foreground">
              Kontribusi per Anggota ({memberBreakdown.length})
            </Text>
          </View>
          <View className="gap-3">
            {memberBreakdown.map((member) => {
              const positive = member.net_contribution >= 0;
              return (
                <View
                  key={member.user_id}
                  className="rounded-xl border border-border/70 p-3.5"
                >
                  <View className="flex-row items-center justify-between gap-2">
                    <View className="min-w-0 flex-1 flex-row items-center gap-2.5">
                      <View className="h-9 w-9 items-center justify-center rounded-full bg-emerald-500/10">
                        <Text className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
                          {member.name.charAt(0).toUpperCase()}
                        </Text>
                      </View>
                      <View className="min-w-0 flex-1">
                        <Text
                          numberOfLines={1}
                          className="text-sm font-medium text-foreground"
                        >
                          {member.name}
                        </Text>
                        <Text className="text-xs text-muted-foreground">
                          {member.transaction_count} transaksi
                        </Text>
                      </View>
                    </View>
                    <Badge variant="secondary">
                      {ROLE_LABELS[member.role] ?? member.role}
                    </Badge>
                  </View>
                  <View className="mt-3 gap-1.5 border-t border-border/60 pt-2.5">
                    <View className="flex-row justify-between">
                      <Text className="text-xs text-muted-foreground">
                        Pemasukan
                      </Text>
                      <Text className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                        +{formatMoney(member.total_income, currency)}
                      </Text>
                    </View>
                    <View className="flex-row justify-between">
                      <Text className="text-xs text-muted-foreground">
                        Pengeluaran
                      </Text>
                      <Text className="text-xs font-medium text-red-600 dark:text-red-400">
                        -{formatMoney(member.total_expense, currency)}
                      </Text>
                    </View>
                    <View className="flex-row justify-between border-t border-border/50 pt-1.5">
                      <Text className="text-xs font-medium text-foreground">
                        Selisih
                      </Text>
                      <Text
                        className={`text-xs font-semibold ${
                          positive
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-red-600 dark:text-red-400"
                        }`}
                      >
                        {positive ? "+" : "-"}
                        {formatMoney(Math.abs(member.net_contribution), currency)}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {/* Period Transactions */}
      <View className="rounded-xl border border-border bg-card p-4 shadow-sm">
        <View className="mb-3 flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-2">
            <ArrowUpDown size={16} color="#059669" />
            <Text className="text-base font-semibold text-foreground">
              Transaksi Periode Ini ({report.transactions.length})
            </Text>
          </View>
          <Pressable
            onPress={() =>
              groupId
                ? router.push({ pathname: "/groups/[id]", params: { id: groupId } })
                : router.push("/(tabs)/transactions")
            }
            className="flex-row items-center gap-1"
          >
            <Text className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              Lihat semua
            </Text>
            <ArrowRight size={13} color={emeraldColor} />
          </Pressable>
        </View>

        {report.transactions.length === 0 ? (
          <View
            key="empty-transactions"
            className="rounded-xl border border-dashed border-border py-8 px-4"
          >
            <Text className="text-center text-sm text-muted-foreground">
              Tidak ada transaksi pada periode {periodLabel}
            </Text>
          </View>
        ) : (
          <View key="list-transactions" className="gap-2.5">
            {report.transactions.map((tx) => {
              const isIncome = tx.type === "income";
              const accName = tx.transaction_lines?.[0]?.account_name;
              return (
                <View
                  key={tx.id}
                  className="flex-row items-center justify-between gap-3 rounded-xl border border-border/70 p-3"
                >
                  <View className="min-w-0 flex-1 flex-row items-center gap-2.5">
                    <CategoryIcon
                      iconName={tx.category?.icon}
                      color={tx.category?.color}
                      size={18}
                      showBackground
                    />
                    <View className="min-w-0 flex-1">
                      <View className="flex-row items-center gap-1.5">
                        <Text
                          numberOfLines={1}
                          className="shrink text-sm font-medium text-foreground"
                        >
                          {tx.title || tx.description || "-"}
                        </Text>
                        {tx.is_transfer && (
                          <Badge variant="outline">Transfer</Badge>
                        )}
                      </View>
                      <Text
                        numberOfLines={1}
                        className="mt-0.5 text-xs text-muted-foreground"
                      >
                        {[tx.date, tx.category?.name, accName]
                          .filter(Boolean)
                          .join(" • ")}
                      </Text>
                    </View>
                  </View>
                  <Text
                    className={`shrink-0 text-sm font-semibold ${
                      tx.is_transfer
                        ? "text-muted-foreground"
                        : isIncome
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-red-600 dark:text-red-400"
                    }`}
                  >
                    {isIncome ? "+" : "-"}
                    {formatMoney(Math.abs(tx.total_amount ?? 0), currency)}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </View>
    </View>
  );
}
