import type { ReactNode } from "react";
import { Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatMoney } from "@/lib/accountHelpers";
import { cn } from "@/lib/utils";

type TitleCardProps = {
  total: number;
  title: string;
  icon: ReactNode;
  variant?: "primary" | "neutral" | "income" | "expense";
  currency?: string;
  format?: "currency" | "number";
  subtitle?: string;
  isLoading?: boolean;
  compactMobile?: boolean;
  className?: string;
};

export function TitleCard({
  total,
  title,
  icon,
  variant = "primary",
  currency = "IDR",
  format = "currency",
  subtitle,
  isLoading = false,
  compactMobile = false,
  className,
}: TitleCardProps) {
  const defaultSubtitle =
    variant === "income" || variant === "expense" ? "Bulan ini" : undefined;
  const resolvedSubtitle = subtitle ?? defaultSubtitle;

  const formattedValue =
    format === "number"
      ? (total ?? 0).toLocaleString("id-ID")
      : formatMoney(total ?? 0, currency);

  const inner = (
    <>
      <View
        className={cn(
          "flex-row items-center justify-between gap-1.5",
          compactMobile ? "mb-1.5" : "mb-2",
        )}
      >
        <Text
          numberOfLines={1}
          className={cn(
            "flex-1 text-xs",
            variant === "primary" ? "text-white/90" : "text-muted-foreground",
          )}
        >
          {title}
        </Text>
        <View className="shrink-0">{icon}</View>
      </View>

      {isLoading ? (
        <Skeleton
          className={cn(
            compactMobile ? "h-6 w-28" : "h-8 w-40",
            variant === "primary" && "bg-white/25",
          )}
        />
      ) : (
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          className={cn(
            "font-semibold",
            compactMobile ? "text-lg" : "text-2xl",
            variant === "primary"
              ? "text-white"
              : variant === "income"
                ? "text-emerald-600 dark:text-emerald-400"
                : variant === "expense"
                  ? "text-red-600 dark:text-red-400"
                  : "text-foreground",
          )}
        >
          {formattedValue}
        </Text>
      )}

      {resolvedSubtitle ? (
        <Text
          numberOfLines={1}
          className={cn(
            "mt-1 text-xs",
            variant === "primary" ? "text-white/80" : "text-muted-foreground",
          )}
        >
          {resolvedSubtitle}
        </Text>
      ) : null}
    </>
  );

  if (variant === "primary") {
    return (
      <View className={cn("overflow-hidden rounded-xl shadow-sm", className)}>
        <LinearGradient
          colors={["#059669", "#047857"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ borderRadius: 12 }}
        >
          <View className={compactMobile ? "p-3.5" : "p-4"}>{inner}</View>
        </LinearGradient>
      </View>
    );
  }

  return (
    <View
      className={cn(
        "rounded-xl border border-border bg-card shadow-sm",
        compactMobile ? "p-3.5" : "p-4",
        className,
      )}
    >
      {inner}
    </View>
  );
}
