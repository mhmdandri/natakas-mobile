import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { PieChart as PieChartIcon } from "lucide-react-native";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatMoney } from "@/lib/accountHelpers";
import { resolveCategoryColor } from "@/lib/categoryColor";
import { usePreferences } from "@/providers/PreferencesProvider";
import type { CategoryExpensePoint } from "@/types/dashboard";
import type { Transaction } from "@/types/transaction";

export type CategoryExpenseChartItem = {
  name: string;
  value: number;
  color: string;
};

export function toCategoryExpenseChartData(
  items: CategoryExpensePoint[] = [],
  maxItems = 5,
): CategoryExpenseChartItem[] {
  if (items.length <= maxItems) {
    return items.map((item) => ({
      name: item.name,
      value: item.amount,
      color: item.color || "#6b7280",
    }));
  }
  const topItems = items.slice(0, maxItems).map((item) => ({
    name: item.name,
    value: item.amount,
    color: item.color || "#6b7280",
  }));
  const otherTotal = items
    .slice(maxItems)
    .reduce((acc, item) => acc + item.amount, 0);
  if (otherTotal > 0) {
    topItems.push({ name: "Lainnya", value: otherTotal, color: "#6b7280" });
  }
  return topItems;
}

export function summarizeExpenseCategoriesFromTransactions(
  transactions: Transaction[],
): CategoryExpensePoint[] {
  const byCategory = new Map<string, CategoryExpensePoint>();
  for (const tx of transactions) {
    if (tx.type !== "expense") continue;
    const categoryId = tx.category?.id || tx.category_id || "uncategorized";
    const existing = byCategory.get(categoryId);
    const amount = Math.abs(tx.total_amount ?? 0);
    if (existing) {
      existing.amount += amount;
    } else {
      byCategory.set(categoryId, {
        category_id: categoryId,
        name: tx.category?.name || "Lainnya",
        color: tx.category?.color || "#6b7280",
        icon: tx.category?.icon || "Circle",
        amount,
      });
    }
  }
  return Array.from(byCategory.values()).sort((a, b) => b.amount - a.amount);
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArcSlice(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number,
) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";
  return [
    "M",
    cx,
    cy,
    "L",
    start.x,
    start.y,
    "A",
    r,
    r,
    0,
    largeArcFlag,
    0,
    end.x,
    end.y,
    "Z",
  ].join(" ");
}

type CategoryExpenseChartProps = {
  data: CategoryExpenseChartItem[];
  title?: string;
  currency?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  isLoading?: boolean;
};

export function CategoryExpenseChart({
  data,
  title = "Pengeluaran per Kategori",
  currency = "IDR",
  emptyTitle = "Belum ada pengeluaran bulan ini",
  emptyDescription = "Proporsi pengeluaran berdasarkan kategori akan muncul otomatis.",
  isLoading = false,
}: CategoryExpenseChartProps) {
  const { isDark } = usePreferences();
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const activeTheme = isDark ? "dark" : "light";
  const positiveData = data.filter((d) => d.value > 0);
  const total = positiveData.reduce((sum, d) => sum + d.value, 0);
  const hasData = total > 0;
  const mutedIcon = isDark ? "#a1a1aa" : "#71717a";

  const size = 168;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 78;

  const slices = positiveData.reduce<
    (CategoryExpenseChartItem & {
      pct: number;
      startAngle: number;
      endAngle: number;
      resolvedColor: string;
    })[]
  >((acc, item) => {
    const prevEnd = acc.length > 0 ? acc[acc.length - 1].endAngle : 0;
    const pct = (item.value / total) * 100;
    const sweep = (item.value / total) * 360;
    acc.push({
      ...item,
      pct,
      startAngle: prevEnd,
      endAngle: prevEnd + sweep,
      resolvedColor: resolveCategoryColor(item.color, activeTheme),
    });
    return acc;
  }, []);

  const activeSlice =
    selectedIdx !== null ? slices[selectedIdx] ?? null : null;

  return (
    <View className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <Text className="mb-3 text-base font-medium text-foreground">
        {title}
      </Text>

      {isLoading ? (
        <View className="h-52 items-center justify-center">
          <Skeleton className="h-40 w-40 rounded-full" />
        </View>
      ) : !hasData ? (
        <View className="h-52 items-center justify-center px-4">
          <PieChartIcon size={36} color={mutedIcon} style={{ opacity: 0.45 }} />
          <Text className="mt-2 text-sm font-medium text-foreground">
            {emptyTitle}
          </Text>
          <Text className="mt-1 text-center text-xs text-muted-foreground">
            {emptyDescription}
          </Text>
        </View>
      ) : (
        <View className="items-center gap-3">
          {activeSlice && (
            <Pressable
              onPress={() => setSelectedIdx(null)}
              className="w-full flex-row items-center justify-between rounded-lg border border-border bg-muted/50 px-3 py-2"
            >
              <View className="flex-row items-center gap-2">
                <View
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: activeSlice.resolvedColor }}
                />
                <Text className="text-xs font-semibold text-foreground">
                  {activeSlice.name} ({activeSlice.pct.toFixed(0)}%)
                </Text>
              </View>
              <Text className="text-xs font-semibold text-foreground">
                {formatMoney(activeSlice.value, currency)}
              </Text>
            </Pressable>
          )}

          <Svg width={size} height={size}>
            {slices.length === 1 ? (
              <Circle
                cx={cx}
                cy={cy}
                r={radius}
                fill={slices[0].resolvedColor}
                onPress={() => setSelectedIdx(selectedIdx === 0 ? null : 0)}
              />
            ) : (
              slices.map((slice, idx) => (
                <Path
                  key={`${slice.name}-${idx}`}
                  d={describeArcSlice(
                    cx,
                    cy,
                    radius,
                    slice.startAngle,
                    slice.endAngle,
                  )}
                  fill={slice.resolvedColor}
                  opacity={
                    selectedIdx === null || selectedIdx === idx ? 1 : 0.45
                  }
                  onPress={() =>
                    setSelectedIdx(selectedIdx === idx ? null : idx)
                  }
                />
              ))
            )}
          </Svg>

          {/* Legend with percentages matching web PieChart labels */}
          <View className="w-full flex-row flex-wrap justify-center gap-x-3 gap-y-1.5">
            {slices.map((slice, idx) => (
              <Pressable
                key={`${slice.name}-legend-${idx}`}
                onPress={() =>
                  setSelectedIdx(selectedIdx === idx ? null : idx)
                }
                className="flex-row items-center gap-1.5 rounded-full bg-muted/60 px-2.5 py-1"
              >
                <View
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: slice.resolvedColor }}
                />
                <Text className="text-xs text-foreground">
                  {slice.name}{" "}
                  <Text className="text-muted-foreground">
                    {slice.pct.toFixed(0)}%
                  </Text>
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}
