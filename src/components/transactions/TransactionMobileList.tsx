import { Pressable, Text, View } from "react-native";
import { Edit, Plus, ReceiptText, RotateCcw, Trash2 } from "lucide-react-native";
import type { Transaction } from "@/types/transaction";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { Skeleton } from "@/components/ui/Skeleton";
import { Button } from "@/components/ui/Button";
import { usePreferences } from "@/providers/PreferencesProvider";

type TransactionMobileListProps = {
  transactions: Transaction[];
  onEdit?: (tx: Transaction) => void;
  onDelete?: (tx: Transaction) => void;
  isLoading?: boolean;
  isActionDisabled?: boolean;
  hasActiveFilter?: boolean;
  onResetFilters?: () => void;
  onAddTransaction?: () => void;
  memberNameByUserId?: Record<string, string>;
};

export function TransactionMobileList({
  transactions,
  onEdit,
  onDelete,
  isLoading = false,
  isActionDisabled = false,
  hasActiveFilter = false,
  onResetFilters,
  onAddTransaction,
  memberNameByUserId,
}: TransactionMobileListProps) {
  const { isDark } = usePreferences();
  const mutedColor = isDark ? "#a1a1aa" : "#71717a";

  if (isLoading) {
    return (
      <View key="loading-transactions" className="gap-2.5">
        {[0, 1, 2, 3].map((idx) => (
          <View
            key={idx}
            className="gap-2.5 rounded-xl border border-border/80 bg-card p-3"
          >
            <View className="flex-row items-center gap-3">
              <Skeleton className="h-10 w-10 rounded-lg" />
              <View className="flex-1 gap-1.5">
                <Skeleton className="h-4 w-3/5" />
                <Skeleton className="h-3 w-4/5" />
              </View>
            </View>
            <View className="flex-row items-center justify-between border-t border-border/60 pt-2.5">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-4 w-24" />
            </View>
          </View>
        ))}
      </View>
    );
  }

  if (transactions.length === 0) {
    return (
      <View
        key="empty-transactions"
        className="items-center justify-center rounded-xl border border-dashed border-border bg-card py-12 px-5"
      >
        <ReceiptText size={36} color={mutedColor} style={{ opacity: 0.45 }} />
        <Text className="mt-2.5 text-sm font-medium text-foreground">
          {hasActiveFilter
            ? "Transaksi tidak ditemukan"
            : "Belum ada transaksi"}
        </Text>
        <Text className="mt-1 text-center text-xs text-muted-foreground">
          {hasActiveFilter
            ? "Tidak ada transaksi yang cocok dengan pencarian atau filter yang dipilih."
            : "Mulai catat transaksi pertamamu sekarang."}
        </Text>
        {hasActiveFilter && onResetFilters ? (
          <Button
            variant="outline"
            size="sm"
            onPress={onResetFilters}
            className="mt-4"
          >
            <RotateCcw size={14} color={isDark ? "#fafafa" : "#18181b"} />
            <Text className="text-xs font-medium text-foreground">
              Reset Pencarian &amp; Filter
            </Text>
          </Button>
        ) : !hasActiveFilter && onAddTransaction ? (
          <Button size="sm" onPress={onAddTransaction} className="mt-4">
            <Plus size={14} color="#ffffff" />
            <Text className="text-xs font-medium text-white">
              Tambah Transaksi
            </Text>
          </Button>
        ) : null}
      </View>
    );
  }

  return (
    <View key="list-transactions" className="gap-2.5">
      {transactions.map((t) => {
        const accountName = t.transaction_lines?.[0]?.account_name;
        const categoryName = t.category?.name || "Tanpa Kategori";
        const creatorName = memberNameByUserId
          ? memberNameByUserId[t.created_by_user_id]
          : undefined;
        const meta = [categoryName, accountName, creatorName]
          .filter(Boolean)
          .join(" • ");
        const isIncome = t.type === "income";

        return (
          <View
            key={t.id}
            className="gap-2.5 rounded-xl border border-border/80 bg-card p-3"
          >
            <View className="flex-row items-start gap-3">
              <CategoryIcon
                iconName={t.category?.icon}
                color={t.category?.color}
                size={20}
                showBackground
              />
              <View className="min-w-0 flex-1 gap-0.5">
                <Text
                  numberOfLines={1}
                  className="text-sm font-medium text-foreground"
                >
                  {t.title || t.description || "-"}
                </Text>
                <Text
                  numberOfLines={1}
                  className="text-xs text-muted-foreground"
                >
                  {meta}
                </Text>
              </View>
            </View>

            <View className="flex-row items-center justify-between gap-2 border-t border-border/60 pt-2.5">
              <Text className="text-xs text-muted-foreground">
                {t.date || "-"}
              </Text>

              <View className="flex-row items-center gap-2">
                <Text
                  className={`text-sm font-semibold ${
                    isIncome
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-red-600 dark:text-red-400"
                  }`}
                >
                  {isIncome ? "+" : "-"} Rp{" "}
                  {Math.abs(t.total_amount ?? 0).toLocaleString("id-ID")}
                </Text>

                {(onEdit || onDelete) && (
                  <View className="flex-row items-center gap-0.5">
                    {onEdit && (
                      <Pressable
                        disabled={isActionDisabled}
                        hitSlop={6}
                        onPress={() => onEdit(t)}
                        accessibilityLabel="Edit transaksi"
                        className="h-7 w-7 items-center justify-center rounded-md active:bg-muted"
                      >
                        <Edit size={14} color={mutedColor} />
                      </Pressable>
                    )}
                    {onDelete && (
                      <Pressable
                        disabled={isActionDisabled}
                        hitSlop={6}
                        onPress={() => onDelete(t)}
                        accessibilityLabel="Hapus transaksi"
                        className="h-7 w-7 items-center justify-center rounded-md active:bg-red-50 dark:active:bg-red-950/30"
                      >
                        <Trash2 size={14} color="#ef4444" />
                      </Pressable>
                    )}
                  </View>
                )}
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
}
