import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { Filter, Search, X } from "lucide-react-native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { usePreferences } from "@/providers/PreferencesProvider";
import type { TransactionType } from "@/types/transaction";

type FilterCardProps = {
  filterType: "all" | TransactionType;
  onChangeFilter: (v: "all" | TransactionType) => void;
  searchQuery: string;
  onChangeSearch: (v: string) => void;
  onSubmitSearch?: () => void;
  onClearSearch?: () => void;
  onOpenAdvancedFilter?: () => void;
  hasActiveModalFilter?: boolean;
  periodLabel?: string | null;
  isDisabled?: boolean;
  isSearchDisabled?: boolean;
  isRefreshing?: boolean;
};

export function FilterCard({
  filterType,
  onChangeFilter,
  searchQuery,
  onChangeSearch,
  onSubmitSearch,
  onClearSearch,
  onOpenAdvancedFilter,
  hasActiveModalFilter = false,
  periodLabel,
  isDisabled = false,
  isSearchDisabled = false,
  isRefreshing = false,
}: FilterCardProps) {
  const { isDark } = usePreferences();
  const mutedColor = isDark ? "#a1a1aa" : "#71717a";

  const handleClear = () => {
    if (onClearSearch) {
      onClearSearch();
      return;
    }
    onChangeSearch("");
  };

  return (
    <View className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <View className="gap-3.5">
        <View className="relative justify-center">
          <View className="absolute left-3 z-10">
            <Search size={18} color={mutedColor} />
          </View>
          <Input
            value={searchQuery}
            onChangeText={onChangeSearch}
            returnKeyType="search"
            onSubmitEditing={() => onSubmitSearch?.()}
            placeholder="Cari transaksi..."
            editable={!isSearchDisabled}
            className="h-10 pl-10 pr-9"
          />
          {isRefreshing ? (
            <View className="absolute right-3 z-10">
              <ActivityIndicator size="small" color={mutedColor} />
            </View>
          ) : searchQuery ? (
            <Pressable
              hitSlop={8}
              onPress={handleClear}
              disabled={isSearchDisabled}
              accessibilityLabel="Hapus pencarian"
              className="absolute right-2.5 z-10 p-0.5"
            >
              <X size={16} color={mutedColor} />
            </Pressable>
          ) : null}
        </View>

        <View className="gap-2">
          <View className="flex-row gap-2">
            <Button
              variant={filterType === "all" ? "default" : "outline"}
              size="sm"
              label="Semua"
              onPress={() => onChangeFilter("all")}
              disabled={isDisabled}
              className="flex-1"
            />
            <Button
              variant={filterType === "income" ? "default" : "outline"}
              size="sm"
              label="Pemasukan"
              onPress={() => onChangeFilter("income")}
              disabled={isDisabled}
              className="flex-1"
            />
          </View>
          <View className="flex-row gap-2">
            <Button
              variant={filterType === "expense" ? "default" : "outline"}
              size="sm"
              label="Pengeluaran"
              onPress={() => onChangeFilter("expense")}
              disabled={isDisabled}
              className="flex-1"
            />
            <Button
              variant={hasActiveModalFilter ? "default" : "outline"}
              size="sm"
              onPress={onOpenAdvancedFilter}
              disabled={isDisabled}
              className="flex-1"
            >
              {isRefreshing ? (
                <ActivityIndicator
                  size="small"
                  color={
                    hasActiveModalFilter
                      ? "#ffffff"
                      : isDark
                        ? "#fafafa"
                        : "#18181b"
                  }
                />
              ) : (
                <Filter
                  size={15}
                  color={
                    hasActiveModalFilter
                      ? "#ffffff"
                      : isDark
                        ? "#fafafa"
                        : "#18181b"
                  }
                />
              )}
              <Text
                className={`text-sm font-medium ${
                  hasActiveModalFilter ? "text-white" : "text-foreground"
                }`}
              >
                Filter
              </Text>
            </Button>
          </View>
        </View>

        {periodLabel ? (
          <View className="flex-row items-center justify-between gap-2 border-t border-border/60 pt-2.5">
            <View className="flex-row items-center gap-1.5">
              {isRefreshing && (
                <ActivityIndicator size="small" color="#059669" />
              )}
              <Text className="text-xs text-muted-foreground">
                Periode aktif
              </Text>
            </View>
            <Text className="text-xs font-medium text-foreground">
              {periodLabel}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}
