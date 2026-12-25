import { Text, View } from "react-native";
import { CreditCard, TrendingUp, Wallet } from "lucide-react-native";
import { formatMoney, getCurrencySymbol } from "@/lib/accountHelpers";
import type { Account } from "@/types/account";

type AccountStatsProps = {
  accounts: Account[];
  showBalances: boolean;
};

export function AccountStats({ accounts, showBalances }: AccountStatsProps) {
  const hasAccounts = accounts.length > 0;
  const getTxCount = (acc: Account) => acc.transaction_lines?.length ?? 0;

  const mostUsedAccount = hasAccounts
    ? accounts.reduce((max, acc) =>
        getTxCount(acc) > getTxCount(max) ? acc : max,
      )
    : null;

  const highestBalanceAccount = hasAccounts
    ? accounts.reduce((max, acc) =>
        (acc.balance ?? 0) > (max.balance ?? 0) ? acc : max,
      )
    : null;

  return (
    <View className="gap-4">
      <View className="rounded-xl border border-border bg-card p-4 shadow-sm">
        <View className="mb-3 flex-row items-center justify-between">
          <Text className="text-base font-medium text-foreground">
            Total Rekening
          </Text>
          <CreditCard size={20} color="#059669" />
        </View>
        <Text className="text-2xl font-semibold text-foreground">
          {accounts.length}
        </Text>
        <Text className="mt-1.5 text-sm text-muted-foreground">
          Rekening aktif
        </Text>
      </View>

      <View className="rounded-xl border border-border bg-card p-4 shadow-sm">
        <View className="mb-3 flex-row items-center justify-between">
          <Text className="text-base font-medium text-foreground">
            Rekening Terbanyak
          </Text>
          <TrendingUp size={20} color="#059669" />
        </View>
        <Text numberOfLines={1} className="text-2xl font-semibold text-foreground">
          {mostUsedAccount?.name || "-"}
        </Text>
        <Text className="mt-1.5 text-sm text-muted-foreground">
          {hasAccounts
            ? `${getTxCount(mostUsedAccount!)} transaksi`
            : "Belum ada data transaksi"}
        </Text>
      </View>

      <View className="rounded-xl border border-border bg-card p-4 shadow-sm">
        <View className="mb-3 flex-row items-center justify-between">
          <Text className="text-base font-medium text-foreground">
            Saldo Terbesar
          </Text>
          <Wallet size={20} color="#059669" />
        </View>
        <Text numberOfLines={1} className="text-2xl font-semibold text-foreground">
          {highestBalanceAccount?.name || "-"}
        </Text>
        <Text className="mt-1.5 text-sm text-muted-foreground">
          {hasAccounts
            ? showBalances
              ? formatMoney(
                  highestBalanceAccount?.balance ?? 0,
                  highestBalanceAccount?.currency || "IDR",
                )
              : `${getCurrencySymbol(highestBalanceAccount?.currency || "IDR")} ••••••••`
            : "Belum ada saldo"}
        </Text>
      </View>
    </View>
  );
}
