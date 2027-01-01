import { useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import {
  ChevronRight,
  PieChart as PieChartIcon,
  X,
} from "lucide-react-native";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatMoney } from "@/lib/accountHelpers";
import {
  normalizeHexColor,
  resolveCategoryColor,
  toSoftBackground,
} from "@/lib/categoryColor";
import { usePreferences } from "@/providers/PreferencesProvider";
import type { CategoryExpensePoint } from "@/types/dashboard";
import type { Transaction } from "@/types/transaction";

export type CategoryExpenseChartItem = {
  name: string;
  value: number;
  color: string;
  icon?: string;
  children?: CategoryExpenseChartItem[];
};

function hexToHsl(hex: string): [number, number, number] {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
  else if (max === g) h = ((b - r) / d + 2) * 60;
  else h = ((r - g) / d + 4) * 60;
  return [h, s, l];
}

function hslToHex(h: number, s: number, l: number): string {
  const hue2rgb = (p: number, q: number, t: number) => {
    let tn = t;
    if (tn < 0) tn += 1;
    if (tn > 1) tn -= 1;
    if (tn < 1 / 6) return p + (q - p) * 6 * tn;
    if (tn < 1 / 2) return q;
    if (tn < 2 / 3) return p + (q - p) * (2 / 3 - tn) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const toHex = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v * 255)))
      .toString(16)
      .padStart(2, "0");
  return `#${toHex(hue2rgb(p, q, h / 360 + 1 / 3))}${toHex(
    hue2rgb(p, q, h / 360),
  )}${toHex(hue2rgb(p, q, h / 360 - 1 / 3))}`.toUpperCase();
}

function buildDistinctCategoryColors(
  items: CategoryExpenseChartItem[],
  theme: "light" | "dark",
): string[] {
  const used = new Set<string>();
  return items.map((item) => {
    const base = resolveCategoryColor(item.color, theme);
    const baseHex = normalizeHexColor(base);
    if (!baseHex) {
      used.add(base);
      return base;
    }
    let candidate = baseHex;
    if (used.has(candidate)) {
      const [h, s, l] = hexToHsl(baseHex);
      let step = 1;
      while (used.has(candidate) && step <= 12) {
        candidate = hslToHex((h + 137.508 * step) % 360, s, l);
        step += 1;
      }
    }
    used.add(candidate);
    return candidate;
  });
}

export function toCategoryExpenseChartData(
  items: CategoryExpensePoint[] = [],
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
  const topItems: CategoryExpenseChartItem[] = items
    .slice(0, maxItems)
    .map((item) => ({
      name: item.name,
      value: item.amount,
      color: item.color || "#6b7280",
      icon: item.icon || "Circle",
    }));
  const otherTotal = items
    .slice(maxItems)
    .reduce((acc, item) => acc + item.amount, 0);
  if (otherTotal > 0) {
    topItems.push({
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

function describeDonutArc(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  startAngle: number,
  endAngle: number,
): string {
  const outerStart = polarToCartesian(cx, cy, outerR, endAngle);
  const outerEnd = polarToCartesian(cx, cy, outerR, startAngle);
  const innerStart = polarToCartesian(cx, cy, innerR, startAngle);
  const innerEnd = polarToCartesian(cx, cy, innerR, endAngle);
  const largeArc = endAngle - startAngle <= 180 ? "0" : "1";

  return [
    "M",
    outerStart.x,
    outerStart.y,
    "A",
    outerR,
    outerR,
    0,
    largeArc,
    0,
    outerEnd.x,
    outerEnd.y,
    "L",
    innerStart.x,
    innerStart.y,
    "A",
    innerR,
    innerR,
    0,
    largeArc,
    1,
    innerEnd.x,
    innerEnd.y,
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
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const activeTheme = isDark ? "dark" : "light";
  const positiveData = useMemo(
    () => data.filter((d) => d.value > 0),
    [data],
  );
  const displayColors = useMemo(
    () => buildDistinctCategoryColors(positiveData, activeTheme),
    [activeTheme, positiveData],
  );

  const total = positiveData.reduce((sum, d) => sum + d.value, 0);
  const hasData = total > 0;
  const mutedIcon = isDark ? "#a1a1aa" : "#71717a";
  const cardStroke = isDark ? "#18181b" : "#ffffff";

  const othersItem = positiveData.find(
    (item) => item.name === "Lainnya" && item.children?.length,
  );

  const formatPercent = (value: number) => {
    if (total <= 0) return "0%";
    const pct = (value / total) * 100;
    return pct > 0 && pct < 1 ? `${pct.toFixed(1)}%` : `${Math.round(pct)}%`;
  };

  const size = 200;
  const cx = size / 2;
  const cy = size / 2;
  const innerR = 58;
  const baseOuterR = 84;
  const activeOuterR = 90;

  const slices = positiveData.reduce<
    (CategoryExpenseChartItem & {
      startAngle: number;
      endAngle: number;
      resolvedColor: string;
    })[]
  >((acc, item, idx) => {
    const prevEnd = acc.length > 0 ? acc[acc.length - 1].endAngle : 0;
    const sweep = (item.value / total) * 360;
    acc.push({
      ...item,
      startAngle: prevEnd,
      endAngle: prevEnd + sweep,
      resolvedColor: displayColors[idx] ?? item.color,
    });
    return acc;
  }, []);

  const activeSlice =
    activeIndex !== null ? (slices[activeIndex] ?? null) : null;

  return (
    <View className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <Text className="mb-4 text-base font-medium text-foreground">
        {title}
      </Text>

      {isLoading ? (
        <View className="h-56 items-center justify-center">
          <Skeleton className="h-44 w-44 rounded-full" />
        </View>
      ) : !hasData ? (
        <View className="h-56 items-center justify-center px-4">
          <PieChartIcon
            size={38}
            color={mutedIcon}
            style={{ opacity: 0.4 }}
          />
          <Text className="mt-2 text-sm font-medium text-foreground">
            {emptyTitle}
          </Text>
          <Text className="mt-1 text-center text-xs text-muted-foreground">
            {emptyDescription}
          </Text>
        </View>
      ) : (
        <View className="items-center gap-4">
          {/* Donut Chart + Center Total */}
          <View
            style={{ width: size, height: size }}
            className="relative items-center justify-center"
          >
            <Svg width={size} height={size}>
              {slices.length === 1 ? (
                <Circle
                  cx={cx}
                  cy={cy}
                  r={(baseOuterR + innerR) / 2}
                  stroke={slices[0].resolvedColor}
                  strokeWidth={baseOuterR - innerR}
                  fill="none"
                  onPress={() => setActiveIndex(activeIndex === 0 ? null : 0)}
                />
              ) : (
                slices.map((slice, idx) => {
                  const pad = slice.endAngle - slice.startAngle > 4 ? 1.2 : 0;
                  const isSliceActive = activeIndex === idx;
                  const outerR = isSliceActive ? activeOuterR : baseOuterR;
                  return (
                    <Path
                      key={`${slice.name}-${idx}`}
                      d={describeDonutArc(
                        cx,
                        cy,
                        outerR,
                        innerR,
                        slice.startAngle + pad / 2,
                        slice.endAngle - pad / 2,
                      )}
                      fill={slice.resolvedColor}
                      stroke={cardStroke}
                      strokeWidth={2}
                      opacity={
                        activeIndex === null || isSliceActive ? 1 : 0.55
                      }
                      onPress={() => {
                        if (slice.children?.length) {
                          setDetailOpen(true);
                        } else {
                          setActiveIndex(isSliceActive ? null : idx);
                        }
                      }}
                    />
                  );
                })
              )}
            </Svg>

            <View
              pointerEvents="none"
              className="absolute inset-0 items-center justify-center px-6"
            >
              <Text
                numberOfLines={1}
                className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground"
              >
                {activeSlice ? activeSlice.name : "Total"}
              </Text>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                className="mt-0.5 max-w-[104px] text-center text-sm font-semibold text-foreground"
              >
                {formatMoney(activeSlice ? activeSlice.value : total, currency)}
              </Text>
              {activeSlice && (
                <Text className="text-[10px] text-muted-foreground">
                  {formatPercent(activeSlice.value)}
                </Text>
              )}
            </View>
          </View>

          {/* Vertical Legend with category icons */}
          <View className="w-full gap-1">
            {slices.map((entry, index) => {
              const active = activeIndex === index;
              const hasDetails = Boolean(entry.children?.length);

              return (
                <Pressable
                  key={`legend-${entry.name}-${index}`}
                  onPress={() => {
                    if (hasDetails) {
                      setDetailOpen(true);
                    } else {
                      setActiveIndex(active ? null : index);
                    }
                  }}
                  className={`flex-row items-center gap-2.5 rounded-lg px-2 py-1.5 ${
                    active ? "bg-muted" : "active:bg-muted/60"
                  }`}
                >
                  <View
                    className="h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                    style={{
                      backgroundColor: toSoftBackground(entry.resolvedColor),
                    }}
                  >
                    <CategoryIcon
                      iconName={entry.icon}
                      color={entry.resolvedColor}
                      size={15}
                      showBackground={false}
                      adaptToTheme={false}
                    />
                  </View>

                  <View className="min-w-0 flex-1">
                    <View className="flex-row items-center justify-between gap-2">
                      <Text
                        numberOfLines={1}
                        className="flex-1 text-xs font-medium text-foreground"
                      >
                        {entry.name}
                      </Text>
                      <View className="flex-row items-center gap-1">
                        <Text className="text-xs text-muted-foreground">
                          {formatPercent(entry.value)}
                        </Text>
                        {hasDetails && (
                          <ChevronRight size={13} color={mutedIcon} />
                        )}
                      </View>
                    </View>
                    <Text className="mt-0.5 text-[11px] text-muted-foreground">
                      {formatMoney(entry.value, currency)}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {/* Rincian Kategori Lainnya Modal */}
      <Modal
        visible={detailOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setDetailOpen(false)}
      >
        <Pressable
          className="flex-1 items-center justify-center bg-black/55 px-5"
          onPress={() => setDetailOpen(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            className="max-h-[75%] w-full max-w-sm rounded-2xl border border-border bg-card p-5 shadow-2xl"
          >
            <View className="mb-3 flex-row items-start justify-between gap-2">
              <View className="flex-1">
                <Text className="text-base font-semibold text-foreground">
                  Rincian Kategori Lainnya
                </Text>
                <Text className="mt-0.5 text-xs text-muted-foreground">
                  Kategori di luar 5 pengeluaran terbesar pada periode ini.
                </Text>
              </View>
              <Pressable
                hitSlop={8}
                onPress={() => setDetailOpen(false)}
                className="p-1"
              >
                <X size={18} color={mutedIcon} />
              </Pressable>
            </View>

            <ScrollView contentContainerClassName="gap-1.5 py-1">
              {(othersItem?.children ?? []).map((child, index) => {
                const childColor = resolveCategoryColor(
                  child.color,
                  activeTheme,
                );
                return (
                  <View
                    key={`other-${child.name}-${index}`}
                    className="flex-row items-center gap-2.5 rounded-lg px-2 py-1.5"
                  >
                    <View
                      className="h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                      style={{ backgroundColor: toSoftBackground(childColor) }}
                    >
                      <CategoryIcon
                        iconName={child.icon}
                        color={childColor}
                        size={15}
                        showBackground={false}
                        adaptToTheme={false}
                      />
                    </View>
                    <View className="min-w-0 flex-1">
                      <View className="flex-row items-center justify-between gap-2">
                        <Text
                          numberOfLines={1}
                          className="flex-1 text-xs font-medium text-foreground"
                        >
                          {child.name}
                        </Text>
                        <Text className="text-xs text-muted-foreground">
                          {formatPercent(child.value)}
                        </Text>
                      </View>
                      <Text className="mt-0.5 text-[11px] text-muted-foreground">
                        {formatMoney(child.value, currency)}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
