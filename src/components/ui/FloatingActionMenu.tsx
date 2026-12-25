import { Modal, Pressable, Text, View } from "react-native";
import {
  ArrowRightLeft,
  Plus,
  TrendingDown,
  TrendingUp,
  type LucideIcon,
} from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { cn } from "@/lib/utils";
import { usePreferences } from "@/providers/PreferencesProvider";

export type FloatingActionMenuOption = {
  id: string;
  label: string;
  icon: LucideIcon;
  badgeClass: string;
  iconColorLight: string;
  iconColorDark: string;
  labelClass?: string;
  disabled?: boolean;
  onSelect: () => void;
};

export function getTransactionFloatingOptions({
  onTransfer,
  onIncome,
  onExpense,
}: {
  onTransfer: () => void;
  onIncome: () => void;
  onExpense: () => void;
}): FloatingActionMenuOption[] {
  return [
    {
      id: "transfer",
      label: "Transfer",
      icon: ArrowRightLeft,
      badgeClass: "bg-blue-500/15",
      iconColorLight: "#2563eb",
      iconColorDark: "#60a5fa",
      onSelect: onTransfer,
    },
    {
      id: "income",
      label: "Pemasukan",
      icon: TrendingUp,
      badgeClass: "bg-emerald-500/15",
      iconColorLight: "#059669",
      iconColorDark: "#34d399",
      onSelect: onIncome,
    },
    {
      id: "expense",
      label: "Pengeluaran",
      icon: TrendingDown,
      badgeClass: "bg-red-500/15",
      iconColorLight: "#dc2626",
      iconColorDark: "#f87171",
      onSelect: onExpense,
    },
  ];
}

type FloatingActionMenuProps = {
  options: FloatingActionMenuOption[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  disabled?: boolean;
  bottomOffset?: number;
};

export function FloatingActionMenu({
  options,
  open,
  onOpenChange,
  disabled = false,
  bottomOffset = 78,
}: FloatingActionMenuProps) {
  const insets = useSafeAreaInsets();
  const { isDark } = usePreferences();
  const resolvedBottom = insets.bottom + bottomOffset;

  return (
    <>
      {!open && (
        <View
          pointerEvents="box-none"
          style={{ bottom: resolvedBottom, right: 16 }}
          className="absolute z-40"
        >
          <Pressable
            disabled={disabled}
            onPress={() => onOpenChange(true)}
            accessibilityLabel="Tambah"
            className="h-12 w-12 items-center justify-center rounded-full bg-emerald-600 shadow-lg active:scale-95 active:bg-emerald-700"
          >
            <Plus size={24} color="#ffffff" />
          </Pressable>
        </View>
      )}

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => onOpenChange(false)}
      >
        <Pressable
          className="flex-1 bg-black/30"
          onPress={() => onOpenChange(false)}
        >
          <View
            pointerEvents="box-none"
            style={{ bottom: resolvedBottom, right: 16 }}
            className="absolute items-end gap-2.5"
          >
            <View className="items-end gap-2">
              {options.map((option) => {
                const Icon = option.icon;
                return (
                  <Pressable
                    key={option.id}
                    disabled={disabled || option.disabled}
                    onPress={() => {
                      onOpenChange(false);
                      option.onSelect();
                    }}
                    className="flex-row items-center gap-2.5 rounded-full border border-border bg-card py-1.5 pl-3.5 pr-1.5 shadow-lg active:scale-95"
                  >
                    <Text
                      className={cn(
                        "text-sm font-medium text-foreground",
                        option.labelClass,
                      )}
                    >
                      {option.label}
                    </Text>
                    <View
                      className={cn(
                        "h-9 w-9 items-center justify-center rounded-full",
                        option.badgeClass,
                      )}
                    >
                      <Icon
                        size={16}
                        color={
                          isDark ? option.iconColorDark : option.iconColorLight
                        }
                      />
                    </View>
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              onPress={() => onOpenChange(false)}
              accessibilityLabel="Tutup menu tambah"
              className="h-12 w-12 items-center justify-center rounded-full bg-emerald-600 shadow-lg active:scale-95 active:bg-emerald-700"
            >
              <View style={{ transform: [{ rotate: "45deg" }] }}>
                <Plus size={24} color="#ffffff" />
              </View>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}
