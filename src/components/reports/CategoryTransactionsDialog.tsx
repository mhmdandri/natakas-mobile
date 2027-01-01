import { useMemo, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowRight,
  Calendar,
  Edit,
  Search,
  Trash2,
  User,
  Wallet,
  X,
} from "lucide-react-native";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { formatMoney } from "@/lib/accountHelpers";
import { usePreferences } from "@/providers/PreferencesProvider";
import type { CategoryBreakdownItem } from "@/types/report";
import type { Transaction } from "@/types/transaction";

type CategoryTransactionsDialogProps = {
  open: boolean;
  onClose: () => void;
  category: CategoryBreakdownItem | null;
  transactions: Transaction[];
  currency: string;
  periodLabel: string;
  memberNameById?: Map<string, string>;
  onNavigateDetail?: () => void;
  onEdit?: (tx: Transaction) => void;
  onDelete?: (tx: Transaction) => void;
  isActionDisabled?: boolean;
};

function getAccountNames(tx: Transaction): string {
  const names = (tx.transaction_lines ?? [])
    .map((line) => line.account_name?.trim())
    .filter((name): name is string => Boolean(name));
  return Array.from(new Set(names)).join(", ");
}

export function CategoryTransactionsDialog({
  open,
  onClose,
  category,
  transactions,
  currency,
  periodLabel,
  memberNameById,
  onNavigateDetail,
  onEdit,
  onDelete,
  isActionDisabled = false,
}: CategoryTransactionsDialogProps) {
  const insets = useSafeAreaInsets();
  const { isDark } = usePreferences();
  const [searchQuery, setSearchQuery] = useState("");

  const handleClose = () => {
    setSearchQuery("");
    onClose();
  };

  const isIncome = category?.type === "income";
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const mutedColor = isDark ? "#a1a1aa" : "#71717a";

  const filteredTransactions = useMemo(() => {
    if (!normalizedQuery) return transactions;
    return transactions.filter((tx) => {
      const accountNames = getAccountNames(tx);
      const memberName = memberNameById?.get(tx.created_by_user_id) ?? "";
      return [tx.title, tx.description, tx.date, accountNames, memberName]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(normalizedQuery);
    });
  }, [memberNameById, normalizedQuery, transactions]);

  const filteredTotal = useMemo(
    () =>
      filteredTransactions.reduce(
        (sum, tx) => sum + Math.abs(tx.total_amount ?? 0),
        0,
      ),
    [filteredTransactions],
  );

  return (
    <Modal
      visible={open && Boolean(category)}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <View className="flex-1 justify-end bg-black/50">
        <View
          style={{ paddingBottom: Math.max(insets.bottom, 16) }}
          className="max-h-[85%] rounded-t-2xl border-t border-border bg-card"
        >
          {category && (
            <>
              <View className="gap-3 border-b border-border/70 px-5 pt-5 pb-4">
                <View className="flex-row items-start justify-between gap-2">
                  <View className="min-w-0 flex-1 flex-row items-center gap-3">
                    <CategoryIcon
                      iconName={category.icon}
                      color={category.color}
                      size={20}
                      showBackground
                    />
                    <View className="min-w-0 flex-1">
                      <View className="flex-row flex-wrap items-center gap-2">
                        <Text
                          numberOfLines={1}
                          className="text-base font-semibold text-foreground"
                        >
                          {category.name}
                        </Text>
                        <Badge
                          variant="secondary"
                          className={
                            isIncome ? "bg-emerald-500/10" : "bg-red-500/10"
                          }
                          textClassName={
                            isIncome
                              ? "text-emerald-700 dark:text-emerald-300"
                              : "text-red-700 dark:text-red-300"
                          }
                        >
                          {isIncome ? "Pemasukan" : "Pengeluaran"}
                        </Badge>
                      </View>
                      <Text className="mt-0.5 text-xs text-muted-foreground">
                        Periode {periodLabel}
                      </Text>
                    </View>
                  </View>
                  <Pressable hitSlop={8} onPress={handleClose} className="p-1">
                    <X size={18} color={mutedColor} />
                  </Pressable>
                </View>

                <View className="flex-row items-center justify-between gap-2 rounded-xl border border-border/70 bg-muted/40 px-3.5 py-2.5">
                  <View className="flex-1">
                    <Text className="text-[11px] text-muted-foreground">
                      Total {isIncome ? "pemasukan" : "pengeluaran"} kategori
                    </Text>
                    <Text className="text-xs text-muted-foreground">
                      {category.transaction_count} transaksi •{" "}
                      {category.percentage}% dari total{" "}
                      {isIncome ? "pemasukan" : "pengeluaran"}
                    </Text>
                  </View>
                  <Text
                    className={`text-base font-semibold ${
                      isIncome
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-red-600 dark:text-red-400"
                    }`}
                  >
                    {isIncome ? "+" : "-"}
                    {formatMoney(category.amount, currency)}
                  </Text>
                </View>

                {transactions.length > 5 && (
                  <View className="relative justify-center">
                    <View className="absolute left-3 z-10">
                      <Search size={15} color={mutedColor} />
                    </View>
                    <Input
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                      placeholder="Cari transaksi, rekening, atau tanggal..."
                      className="h-9 pl-9 pr-8 text-xs"
                    />
                    {searchQuery ? (
                      <Pressable
                        hitSlop={8}
                        onPress={() => setSearchQuery("")}
                        className="absolute right-2.5 z-10"
                      >
                        <X size={14} color={mutedColor} />
                      </Pressable>
                    ) : null}
                  </View>
                )}
              </View>

              <ScrollView contentContainerClassName="gap-2.5 px-5 py-4">
                {normalizedQuery && filteredTransactions.length > 0 ? (
                  <View className="flex-row items-center justify-between">
                    <Text className="text-xs text-muted-foreground">
                      {filteredTransactions.length} dari {transactions.length}{" "}
                      transaksi
                    </Text>
                    <Text className="text-xs font-medium text-foreground">
                      Subtotal: {formatMoney(filteredTotal, currency)}
                    </Text>
                  </View>
                ) : null}

                {filteredTransactions.length === 0 ? (
                  <View className="rounded-xl border border-dashed border-border py-10 px-4">
                    <Text className="text-center text-sm text-muted-foreground">
                      {normalizedQuery
                        ? `Tidak ada transaksi yang cocok dengan "${searchQuery.trim()}".`
                        : "Tidak ada transaksi untuk kategori ini pada periode yang dipilih."}
                    </Text>
                  </View>
                ) : (
                  filteredTransactions.map((tx) => {
                    const txIsIncome = tx.type === "income";
                    const accountNames = getAccountNames(tx);
                    const memberName = memberNameById?.get(
                      tx.created_by_user_id,
                    );
                    const titleText = tx.title || tx.description || "-";
                    const showDesc =
                      Boolean(tx.description) && tx.description !== tx.title;

                    return (
                      <View
                        key={tx.id}
                        className="gap-2 rounded-xl border border-border/70 p-3"
                      >
                        <View className="gap-1">
                          <Text
                            numberOfLines={1}
                            className="text-sm font-medium text-foreground"
                          >
                            {titleText}
                          </Text>
                          {showDesc && (
                            <Text
                              numberOfLines={2}
                              className="text-xs text-muted-foreground"
                            >
                              {tx.description}
                            </Text>
                          )}
                          <View className="flex-row flex-wrap items-center gap-x-3 gap-y-1">
                            <View className="flex-row items-center gap-1">
                              <Calendar size={12} color={mutedColor} />
                              <Text className="text-xs text-muted-foreground">
                                {tx.date}
                              </Text>
                            </View>
                            {accountNames ? (
                              <View className="flex-row items-center gap-1">
                                <Wallet size={12} color={mutedColor} />
                                <Text className="text-xs text-muted-foreground">
                                  {accountNames}
                                </Text>
                              </View>
                            ) : null}
                            {memberName ? (
                              <View className="flex-row items-center gap-1">
                                <User size={12} color={mutedColor} />
                                <Text className="text-xs text-muted-foreground">
                                  {memberName}
                                </Text>
                              </View>
                            ) : null}
                          </View>
                        </View>

                        <View className="flex-row items-center justify-between border-t border-border/50 pt-2">
                          <Text
                            className={`text-sm font-semibold ${
                              txIsIncome
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-red-600 dark:text-red-400"
                            }`}
                          >
                            {txIsIncome ? "+" : "-"}
                            {formatMoney(
                              Math.abs(tx.total_amount ?? 0),
                              currency,
                            )}
                          </Text>

                          {(onEdit || onDelete) && !tx.is_transfer && (
                            <View className="flex-row items-center gap-1">
                              {onEdit && (
                                <Pressable
                                  disabled={isActionDisabled}
                                  hitSlop={6}
                                  onPress={() => onEdit(tx)}
                                  className="h-7 w-7 items-center justify-center rounded-md active:bg-muted"
                                >
                                  <Edit size={14} color={mutedColor} />
                                </Pressable>
                              )}
                              {onDelete && (
                                <Pressable
                                  disabled={isActionDisabled}
                                  hitSlop={6}
                                  onPress={() => onDelete(tx)}
                                  className="h-7 w-7 items-center justify-center rounded-md active:bg-red-50 dark:active:bg-red-950/30"
                                >
                                  <Trash2 size={14} color="#ef4444" />
                                </Pressable>
                              )}
                            </View>
                          )}
                        </View>
                      </View>
                    );
                  })
                )}
              </ScrollView>

              <View className="flex-row items-center justify-between gap-3 border-t border-border/70 px-5 pt-3">
                {onNavigateDetail ? (
                  <Pressable
                    onPress={onNavigateDetail}
                    className="flex-row items-center gap-1 active:opacity-75"
                  >
                    <Text className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      Lihat semua transaksi
                    </Text>
                    <ArrowRight
                      size={14}
                      color={isDark ? "#34d399" : "#059669"}
                    />
                  </Pressable>
                ) : (
                  <View />
                )}
                <Button variant="outline" size="sm" label="Tutup" onPress={handleClose} />
              </View>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}
