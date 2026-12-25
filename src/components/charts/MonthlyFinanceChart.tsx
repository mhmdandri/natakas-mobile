import React, { useState } from "react";
import { Pressable, Text, View, type LayoutChangeEvent } from "react-native";
import Svg, { Line, Rect, Text as SvgText } from "react-native-svg";
import { BarChart3 } from "lucide-react-native";
import { Skeleton } from "@/components/ui/Skeleton";
import { usePreferences } from "@/providers/PreferencesProvider";
import { formatMoney } from "@/lib/accountHelpers";

export type MonthlyPoint = {
  month: string;
  income: number;
  expense: number;
};

type MonthlyFinanceChartProps = {
  data: MonthlyPoint[];
  title?: string;
  height?: number;
  currency?: string;
  isLoading?: boolean;
};

function formatShortAxis(value: number): string {
  if (value === 0) return "0";
  if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(1)}M`;
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}jt`;
  if (value >= 1_000) return `${Math.round(value / 1_000)}rb`;
  return String(Math.round(value));
}

export function MonthlyFinanceChart({
  data,
  title = "Grafik Keuangan Bulanan",
  height = 220,
  currency = "IDR",
  isLoading = false,
}: MonthlyFinanceChartProps) {
  const { isDark } = usePreferences();
  const [chartWidth, setChartWidth] = useState(300);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const hasActivity = data.some((d) => d.income > 0 || d.expense > 0);
  const axisColor = isDark ? "#a1a1aa" : "#71717a";
  const gridColor = isDark ? "rgba(255,255,255,0.08)" : "#e4e4e7";

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = Math.floor(e.nativeEvent.layout.width);
    if (w > 0 && w !== chartWidth) setChartWidth(w);
  };

  const maxVal = Math.max(
    1,
    ...data.flatMap((d) => [d.income ?? 0, d.expense ?? 0]),
  );
  const paddingLeft = 40;
  const paddingRight = 8;
  const paddingTop = 12;
  const paddingBottom = 26;
  const plotWidth = Math.max(100, chartWidth - paddingLeft - paddingRight);
  const plotHeight = Math.max(100, height - paddingTop - paddingBottom);
  const groupWidth = data.length > 0 ? plotWidth / data.length : plotWidth;
  const barWidth = Math.min(18, Math.max(7, groupWidth * 0.28));
  const barGap = 3;

  const activePoint =
    selectedIndex !== null ? data[selectedIndex] ?? null : null;

  return (
    <View className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <Text className="mb-3 text-base font-medium text-foreground">
        {title}
      </Text>

      {isLoading ? (
        <View style={{ height }} className="justify-end gap-3 pt-4">
          <View className="flex-1 flex-row items-end gap-4 px-2">
            {[60, 45, 75, 50, 65, 40].map((pct, idx) => (
              <View
                key={idx}
                className="h-full flex-1 flex-row items-end gap-1.5"
              >
                <Skeleton
                  style={{ height: `${pct}%` }}
                  className="flex-1 rounded-t"
                />
                <Skeleton
                  style={{ height: `${Math.max(20, pct - 20)}%` }}
                  className="flex-1 rounded-t"
                />
              </View>
            ))}
          </View>
          <Skeleton className="h-4 w-full" />
        </View>
      ) : !hasActivity ? (
        <View style={{ height }} className="items-center justify-center px-4">
          <BarChart3 size={36} color={axisColor} style={{ opacity: 0.45 }} />
          <Text className="mt-2 text-sm font-medium text-foreground">
            Belum ada aktivitas keuangan
          </Text>
          <Text className="mt-1 text-center text-xs text-muted-foreground">
            Grafik pemasukan &amp; pengeluaran 6 bulan terakhir akan tampil di
            sini.
          </Text>
        </View>
      ) : (
        <View onLayout={handleLayout}>
          {activePoint && (
            <Pressable
              onPress={() => setSelectedIndex(null)}
              className="mb-2 flex-row items-center justify-between rounded-lg border border-border bg-muted/50 px-3 py-2"
            >
              <Text className="text-xs font-semibold text-foreground">
                {activePoint.month}
              </Text>
              <View className="flex-row items-center gap-3">
                <Text className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  +{formatMoney(activePoint.income, currency)}
                </Text>
                <Text className="text-xs font-medium text-red-600 dark:text-red-400">
                  -{formatMoney(activePoint.expense, currency)}
                </Text>
              </View>
            </Pressable>
          )}

          <Svg width={chartWidth} height={height}>
            {[0, 0.5, 1].map((ratio) => {
              const y = paddingTop + plotHeight * (1 - ratio);
              return (
                <React.Fragment key={ratio}>
                  <Line
                    x1={paddingLeft}
                    y1={y}
                    x2={chartWidth - paddingRight}
                    y2={y}
                    stroke={gridColor}
                    strokeWidth={1}
                  />
                  <SvgText
                    x={paddingLeft - 6}
                    y={y + 3}
                    fontSize={10}
                    fill={axisColor}
                    textAnchor="end"
                  >
                    {formatShortAxis(maxVal * ratio)}
                  </SvgText>
                </React.Fragment>
              );
            })}

            {data.map((d, idx) => {
              const cx = paddingLeft + groupWidth * idx + groupWidth / 2;
              const incH = Math.max(
                d.income > 0 ? 3 : 0,
                (d.income / maxVal) * plotHeight,
              );
              const expH = Math.max(
                d.expense > 0 ? 3 : 0,
                (d.expense / maxVal) * plotHeight,
              );
              const incX = cx - barWidth - barGap / 2;
              const expX = cx + barGap / 2;
              const baseLine = paddingTop + plotHeight;
              const dimmed = selectedIndex !== null && selectedIndex !== idx;

              return (
                <React.Fragment key={`${d.month}-${idx}`}>
                  <Rect
                    x={incX}
                    y={baseLine - incH}
                    width={barWidth}
                    height={incH}
                    rx={3}
                    fill="#10b981"
                    opacity={dimmed ? 0.45 : 1}
                    onPress={() =>
                      setSelectedIndex(selectedIndex === idx ? null : idx)
                    }
                  />
                  <Rect
                    x={expX}
                    y={baseLine - expH}
                    width={barWidth}
                    height={expH}
                    rx={3}
                    fill="#ef4444"
                    opacity={dimmed ? 0.45 : 1}
                    onPress={() =>
                      setSelectedIndex(selectedIndex === idx ? null : idx)
                    }
                  />
                  <SvgText
                    x={cx}
                    y={height - 6}
                    fontSize={10}
                    fill={axisColor}
                    textAnchor="middle"
                  >
                    {d.month.slice(0, 3)}
                  </SvgText>
                </React.Fragment>
              );
            })}
          </Svg>

          <View className="mt-2 flex-row items-center justify-center gap-5">
            <View className="flex-row items-center gap-1.5">
              <View className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
              <Text className="text-xs text-muted-foreground">Pemasukan</Text>
            </View>
            <View className="flex-row items-center gap-1.5">
              <View className="h-2.5 w-2.5 rounded-sm bg-red-500" />
              <Text className="text-xs text-muted-foreground">Pengeluaran</Text>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}
