import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { ArrowRight, CreditCard, Plus } from "lucide-react-native";
import type { Account } from "@/types/account";
import { accountTypeStyles, formatMoney } from "@/lib/accountHelpers";
import { Skeleton } from "@/components/ui/Skeleton";
import { usePreferences } from "@/providers/PreferencesProvider";

type AccountOverviewCardProps = {
  accounts: Account[];
  isLoading?: boolean;
};

export function AccountOverviewCard({
  accounts,
  isLoading = false,
}: AccountOverviewCardProps) {
  const { isDark } = usePreferences();
  const visibleAccounts = accounts.slice(0, 4);
  const linkColor = isDark ? "#34d399" : "#059669";

  return (
    <View className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <View className="mb-3 flex-row items-center justify-between gap-3">
        <Text className="text-base font-medium text-foreground">
          Rekening Saya
        </Text>
        <Pressable
          onPress={() => router.push("/(tabs)/accounts")}
          className="flex-row items-center gap-1 active:opacity-70"
        >
          <Text className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
            Kelola
          </Text>
          <ArrowRight size={14} color={linkColor} />
        </Pressable>
      </View>

      {isLoading ? (
        <View key="loading-accounts" className="gap-3">
          {[0, 1, 2].map((idx) => (
            <View
              key={idx}
              className="flex-row items-center justify-between gap-3"
            >
              <View className="flex-row items-center gap-2.5">
                <Skeleton className="h-8 w-8 rounded-lg" />
                <View className="gap-1.5">
                  <Skeleton className="h-3.5 w-24" />
                  <Skeleton className="h-3 w-16" />
                </View>
              </View>
              <Skeleton className="h-4 w-20" />
            </View>
          ))}
        </View>
      ) : visibleAccounts.length === 0 ? (
        <View
          key="empty-accounts"
          className="items-center justify-center rounded-lg border border-dashed border-border py-6 px-4"
        >
          <CreditCard
            size={32}
            color={isDark ? "#71717a" : "#a1a1aa"}
            style={{ opacity: 0.5 }}
          />
          <Text className="mt-2 text-sm font-medium text-foreground">
            Belum ada rekening
          </Text>
          <Text className="mt-1 mb-3 max-w-[220px] text-center text-xs text-muted-foreground">
            Buat rekening dulu sebelum mencatat transaksi.
          </Text>
          <Pressable
            onPress={() => router.push("/(tabs)/accounts")}
            className="flex-row items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 active:bg-emerald-700"
          >
            <Plus size={14} color="#ffffff" />
            <Text className="text-xs font-medium text-white">
              Tambah Rekening
            </Text>
          </Pressable>
        </View>
      ) : (
        <View key="list-accounts" className="gap-2.5">
          {visibleAccounts.map((acc) => {
            const style = accountTypeStyles[acc.type] ?? accountTypeStyles.bank;
            const Icon = style.icon;
            const currency = acc.currency || "IDR";
            return (
              <View
                key={acc.id}
                className="flex-row items-center justify-between gap-3 rounded-lg border border-border/70 p-2.5"
              >
                <View className="min-w-0 flex-1 flex-row items-center gap-2.5">
                  <View className={`shrink-0 rounded-lg p-1.5 ${style.bgClass}`}>
                    <Icon size={16} color="#ffffff" />
                  </View>
                  <View className="min-w-0 flex-1">
                    <Text
                      numberOfLines={1}
                      className="text-sm font-medium text-foreground"
                    >
                      {acc.name}
                    </Text>
                    <Text
                      numberOfLines={1}
                      className="text-xs uppercase text-muted-foreground"
                    >
                      {acc.type}
                      {acc.scope === "group" ? " • Grup" : ""}
                      {!acc.is_active ? " • Nonaktif" : ""}
                    </Text>
                  </View>
                </View>
                <Text className="shrink-0 text-sm font-medium text-foreground">
                  {formatMoney(acc.balance ?? 0, currency)}
                </Text>
              </View>
            );
          })}
          {accounts.length > visibleAccounts.length && (
            <Text className="text-center text-xs text-muted-foreground">
              +{accounts.length - visibleAccounts.length} rekening lainnya
            </Text>
          )}
        </View>
      )}
    </View>
  );
}
