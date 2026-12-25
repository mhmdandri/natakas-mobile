import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowUpDown,
  BarChart3,
  CreditCard,
  LayoutDashboard,
  Users,
  type LucideIcon,
} from "lucide-react-native";
import { usePreferences } from "@/providers/PreferencesProvider";
import { cn } from "@/lib/utils";

type TabBarProps = {
  state: {
    index: number;
    routes: { key: string; name: string }[];
  };
  navigateToTab: (routeKey: string) => void;
};

const TAB_CONFIG: Record<string, { label: string; icon: LucideIcon }> = {
  index: { label: "Home", icon: LayoutDashboard },
  transactions: { label: "Transaksi", icon: ArrowUpDown },
  accounts: { label: "Rekening", icon: CreditCard },
  reports: { label: "Laporan", icon: BarChart3 },
  groups: { label: "Grup", icon: Users },
};

export function BottomTabs({ state, navigateToTab }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const { isDark } = usePreferences();

  return (
    <View
      style={{ paddingBottom: Math.max(insets.bottom, 10) }}
      className="border-t border-border bg-card/95 pt-2 dark:bg-zinc-950/95"
    >
      <View className="flex-row items-center justify-around">
        {state.routes.map((route, index) => {
          const config = TAB_CONFIG[route.name];
          if (!config) return null;
          const isFocused = state.index === index;
          const Icon = config.icon;
          const color = isFocused
            ? isDark
              ? "#34d399"
              : "#059669"
            : isDark
              ? "#a1a1aa"
              : "#6b7280";

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={config.label}
              onPress={() => {
                if (!isFocused) {
                  navigateToTab(route.key);
                }
              }}
              className="flex-1 items-center justify-center gap-1 py-1"
            >
              <Icon size={20} color={color} />
              <Text
                numberOfLines={1}
                className={cn(
                  "text-[11px] leading-none",
                  isFocused
                    ? "font-medium text-emerald-600 dark:text-emerald-400"
                    : "text-gray-500 dark:text-zinc-400",
                )}
              >
                {config.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
