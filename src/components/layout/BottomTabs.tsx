import { useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowUpDown,
  BarChart3,
  ChevronRight,
  CreditCard,
  LayoutDashboard,
  ListChevronsUpDown,
  ReceiptText,
  Users,
  X,
  type LucideIcon,
} from "lucide-react-native";
import { NataBottomTabBuddy } from "@/components/buddy/NataBottomTabBuddy";
import { usePreferences } from "@/providers/PreferencesProvider";
import { cn } from "@/lib/utils";

type TabBarProps = {
  state: {
    index: number;
    routes: { key: string; name: string }[];
  };
  navigateToTab: (routeKey: string) => void;
};

type PrimaryTab = {
  routeName: string;
  label: string;
  icon: LucideIcon;
};

type MoreMenuItem = {
  routeName: string;
  label: string;
  description: string;
  icon: LucideIcon;
  badgeClass: string;
  iconLight: string;
  iconDark: string;
};

const LEFT_TABS: readonly PrimaryTab[] = [
  { routeName: "index", label: "Home", icon: LayoutDashboard },
  { routeName: "transactions", label: "Transaksi", icon: ArrowUpDown },
];

const RIGHT_TABS: readonly PrimaryTab[] = [
  { routeName: "accounts", label: "Rekening", icon: CreditCard },
];

const MORE_MENU_ITEMS: readonly MoreMenuItem[] = [
  {
    routeName: "reports",
    label: "Laporan",
    description: "Ringkasan pemasukan, pengeluaran, dan arus kas",
    icon: BarChart3,
    badgeClass: "bg-emerald-500/15 dark:bg-emerald-500/20",
    iconLight: "#059669",
    iconDark: "#34d399",
  },
  {
    routeName: "groups",
    label: "Grup",
    description: "Kelola rekening dan aktivitas keuangan bersama",
    icon: Users,
    badgeClass: "bg-sky-500/15 dark:bg-sky-500/20",
    iconLight: "#0284c7",
    iconDark: "#38bdf8",
  },
  {
    routeName: "split-bills",
    label: "Split Bill",
    description: "Bagi tagihan rata atau per item bareng teman",
    icon: ReceiptText,
    badgeClass: "bg-amber-500/15 dark:bg-amber-500/20",
    iconLight: "#d97706",
    iconDark: "#fbbf24",
  },
];

export function BottomTabs({ state, navigateToTab }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const { isDark } = usePreferences();
  const [moreOpen, setMoreOpen] = useState(false);

  const navigateByName = (routeName: string) => {
    const target = state.routes.find((r) => r.name === routeName);
    if (target) {
      navigateToTab(target.key);
    }
  };

  const activeRouteName = state.routes[state.index]?.name ?? "index";
  const isAssistantActive = activeRouteName === "assistant";
  const isMoreRouteActive = MORE_MENU_ITEMS.some(
    (item) => item.routeName === activeRouteName,
  );
  const isMoreHighlighted = isMoreRouteActive || moreOpen;

  const activeColor = isDark ? "#34d399" : "#059669";
  const inactiveColor = isDark ? "#a1a1aa" : "#6b7280";

  const renderPrimaryTab = (tab: PrimaryTab) => {
    const isFocused = activeRouteName === tab.routeName;
    const Icon = tab.icon;

    return (
      <Pressable
        key={tab.routeName}
        accessibilityRole="button"
        accessibilityState={isFocused ? { selected: true } : {}}
        accessibilityLabel={tab.label}
        onPress={() => {
          setMoreOpen(false);
          if (!isFocused) {
            navigateByName(tab.routeName);
          }
        }}
        className="flex-1 items-center justify-center gap-1 pt-2 pb-0.5"
      >
        <Icon size={20} color={isFocused ? activeColor : inactiveColor} />
        <Text
          numberOfLines={1}
          className={cn(
            "text-[11px] leading-none",
            isFocused
              ? "font-medium text-emerald-600 dark:text-emerald-400"
              : "text-gray-500 dark:text-zinc-400",
          )}
        >
          {tab.label}
        </Text>
      </Pressable>
    );
  };

  return (
    <>
      <View
        style={{
          paddingBottom: Math.max(insets.bottom, 10),
          overflow: "visible",
        }}
        className="z-50 border-t border-border bg-card/95 px-1.5 pt-1 dark:bg-zinc-950/95"
      >
        <View className="flex-row items-end justify-between overflow-visible">
          {LEFT_TABS.map(renderPrimaryTab)}

          <NataBottomTabBuddy
            isActive={isAssistantActive}
            suppressAutoBubble={moreOpen}
            onPressNavigate={() => {
              setMoreOpen(false);
              navigateByName("assistant");
            }}
          />

          {RIGHT_TABS.map(renderPrimaryTab)}

          <Pressable
            accessibilityRole="button"
            accessibilityState={isMoreHighlighted ? { selected: true } : {}}
            accessibilityLabel="Menu lainnya"
            onPress={() => setMoreOpen((open) => !open)}
            className="flex-1 items-center justify-center gap-1 pt-2 pb-0.5"
          >
            <ListChevronsUpDown
              size={20}
              color={isMoreHighlighted ? activeColor : inactiveColor}
            />
            <Text
              numberOfLines={1}
              className={cn(
                "text-[11px] leading-none",
                isMoreHighlighted
                  ? "font-medium text-emerald-600 dark:text-emerald-400"
                  : "text-gray-500 dark:text-zinc-400",
              )}
            >
              Lainnya
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Menu Lainnya Bottom Sheet (mirrors web BottomTabs Sheet) */}
      <Modal
        visible={moreOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setMoreOpen(false)}
      >
        <Pressable
          className="flex-1 justify-end bg-black/50"
          onPress={() => setMoreOpen(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={{ paddingBottom: Math.max(insets.bottom + 12, 20) }}
            className="rounded-t-2xl border-t border-border bg-card"
          >
            <View className="flex-row items-start justify-between border-b border-border px-5 py-4">
              <View className="flex-1 pr-3">
                <Text className="text-base font-semibold text-foreground">
                  Menu Lainnya
                </Text>
                <Text className="mt-0.5 text-xs text-muted-foreground">
                  Akses laporan keuangan, grup bersama, dan split bill
                </Text>
              </View>
              <Pressable
                hitSlop={8}
                onPress={() => setMoreOpen(false)}
                accessibilityLabel="Tutup menu lainnya"
                className="rounded-lg p-1"
              >
                <X size={18} color={inactiveColor} />
              </Pressable>
            </View>

            <View className="gap-2.5 p-4">
              {MORE_MENU_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeRouteName === item.routeName;
                return (
                  <Pressable
                    key={item.routeName}
                    onPress={() => {
                      setMoreOpen(false);
                      navigateByName(item.routeName);
                    }}
                    className={cn(
                      "flex-row items-center gap-3.5 rounded-xl border p-3.5 active:scale-[0.99]",
                      isActive
                        ? "border-emerald-500/40 bg-emerald-50/70 dark:border-emerald-500/30 dark:bg-emerald-950/35"
                        : "border-border/80 bg-card",
                    )}
                  >
                    <View
                      className={cn(
                        "h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                        item.badgeClass,
                      )}
                    >
                      <Icon
                        size={20}
                        color={isDark ? item.iconDark : item.iconLight}
                      />
                    </View>
                    <View className="min-w-0 flex-1">
                      <Text
                        numberOfLines={1}
                        className={cn(
                          "text-sm font-medium",
                          isActive
                            ? "text-emerald-700 dark:text-emerald-300"
                            : "text-foreground",
                        )}
                      >
                        {item.label}
                      </Text>
                      <Text
                        numberOfLines={1}
                        className="mt-0.5 text-xs text-muted-foreground"
                      >
                        {item.description}
                      </Text>
                    </View>
                    <ChevronRight
                      size={16}
                      color={isActive ? activeColor : inactiveColor}
                    />
                  </Pressable>
                );
              })}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}
