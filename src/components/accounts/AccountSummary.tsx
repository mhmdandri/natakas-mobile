import { ScrollView, Text, View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Sparkles, TrendingUp, Wallet } from "lucide-react-native";
import { formatMoney, getCurrencySymbol } from "@/lib/accountHelpers";
import type { Summary } from "@/types/account";

type AccountSummaryProps = {
  summaries: Summary[];
  showBalances: boolean;
};

function Breakdown({
  label,
  value,
  currency,
  showBalances,
  dotClass,
}: {
  label: string;
  value: number;
  currency: string;
  showBalances: boolean;
  dotClass: string;
}) {
  return (
    <View className="flex-1">
      <View className="mb-1 flex-row items-center gap-1.5">
        <View className={`h-1.5 w-1.5 rounded-full ${dotClass}`} />
        <Text className="text-xs text-white/75">{label}</Text>
      </View>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        className="text-xs font-medium text-white"
      >
        {showBalances
          ? formatMoney(value, currency).replace(/\s[A-Z]{3}/, "")
          : "••••"}
      </Text>
    </View>
  );
}

function CurrencyCard({
  summary,
  showBalances,
  isSingleCurrency,
  width,
}: {
  summary: Summary;
  showBalances: boolean;
  isSingleCurrency: boolean;
  width?: number;
}) {
  return (
    <View
      style={width ? { width } : undefined}
      className="rounded-xl bg-white/15 p-4"
    >
      <View className="mb-3.5 flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          <View className="h-8 w-8 items-center justify-center rounded-lg bg-white/20">
            <Text className="text-xs font-semibold text-white">
              {getCurrencySymbol(summary.currency)}
            </Text>
          </View>
          <View>
            <Text className="text-sm font-medium text-white">
              {summary.currency}
            </Text>
            {!isSingleCurrency && (
              <Text className="text-[11px] text-white/65">Mata Uang</Text>
            )}
          </View>
        </View>
        <TrendingUp size={18} color="#a7f3d0" />
      </View>

      <View className="mb-4">
        <Text className="mb-1 text-xs text-white/75">Total</Text>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          className={`font-semibold text-white ${
            isSingleCurrency ? "text-3xl" : "text-2xl"
          }`}
        >
          {showBalances
            ? formatMoney(summary.totalBalance, summary.currency)
            : "••••••••"}
        </Text>
      </View>

      <View className="flex-row gap-2 border-t border-white/20 pt-3.5">
        <Breakdown
          label="Bank"
          value={summary.totalBankBalance}
          currency={summary.currency}
          showBalances={showBalances}
          dotClass="bg-blue-300"
        />
        <Breakdown
          label="E-Wallet"
          value={summary.totalEWalletBalance}
          currency={summary.currency}
          showBalances={showBalances}
          dotClass="bg-purple-300"
        />
        <Breakdown
          label="Cash"
          value={summary.totalCashBalance}
          currency={summary.currency}
          showBalances={showBalances}
          dotClass="bg-emerald-300"
        />
      </View>
    </View>
  );
}

export function AccountSummary({
  summaries,
  showBalances,
}: AccountSummaryProps) {
  const { width: screenWidth } = useWindowDimensions();
  const safeSummaries: Summary[] =
    summaries.length > 0
      ? summaries
      : [
          {
            currency: "IDR",
            totalBalance: 0,
            totalBankBalance: 0,
            totalEWalletBalance: 0,
            totalCashBalance: 0,
          },
        ];
  const isSingleCurrency = safeSummaries.length === 1;
  const cardWidth = Math.max(240, screenWidth - 88);

  return (
    <View className="overflow-hidden rounded-2xl shadow-lg">
      <LinearGradient
        colors={["#059669", "#059669", "#047857"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ borderRadius: 16 }}
      >
        <View className="p-5">
          <View className="mb-5 flex-row items-start justify-between">
            <View>
              <View className="mb-1 flex-row items-center gap-1.5">
                <Sparkles size={15} color="#a7f3d0" />
                <Text className="text-sm font-medium text-white/95">
                  Total Saldo
                </Text>
              </View>
              <Text className="text-xs text-white/75">
                {isSingleCurrency
                  ? "Keseluruhan rekening"
                  : `${safeSummaries.length} mata uang aktif`}
              </Text>
            </View>

            <View className="h-11 w-11 items-center justify-center rounded-2xl bg-white/20">
              <Wallet size={22} color="#ffffff" />
            </View>
          </View>

          {isSingleCurrency ? (
            <CurrencyCard
              summary={safeSummaries[0]}
              showBalances={showBalances}
              isSingleCurrency
            />
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              decelerationRate="fast"
              snapToInterval={cardWidth + 12}
              contentContainerClassName="gap-3"
            >
              {safeSummaries.map((s) => (
                <CurrencyCard
                  key={s.currency}
                  summary={s}
                  showBalances={showBalances}
                  isSingleCurrency={false}
                  width={cardWidth}
                />
              ))}
            </ScrollView>
          )}
        </View>
      </LinearGradient>
    </View>
  );
}
