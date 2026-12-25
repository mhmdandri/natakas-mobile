import { useMemo, useState } from "react";
import {
  FlatList,
  Modal,
  Pressable,
  Text,
  View,
} from "react-native";
import { Check, ChevronDown, Search, X } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { cn } from "@/lib/utils";
import { Input } from "./Input";
import { usePreferences } from "@/providers/PreferencesProvider";

export type SelectOption = {
  value: string;
  label: string;
  sublabel?: string;
  badge?: string;
};

type SelectFieldProps = {
  value: string;
  options: SelectOption[];
  onValueChange: (value: string) => void;
  placeholder?: string;
  title?: string;
  searchable?: boolean;
  disabled?: boolean;
  className?: string;
};

export function SelectField({
  value,
  options,
  onValueChange,
  placeholder = "Pilih...",
  title = "Pilih opsi",
  searchable = false,
  disabled = false,
  className,
}: SelectFieldProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const insets = useSafeAreaInsets();
  const { isDark } = usePreferences();

  const selected = useMemo(
    () => options.find((opt) => opt.value === value),
    [options, value],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        o.value.toLowerCase().includes(q) ||
        (o.sublabel ?? "").toLowerCase().includes(q),
    );
  }, [options, query]);

  return (
    <>
      <Pressable
        disabled={disabled}
        onPress={() => {
          setQuery("");
          setOpen(true);
        }}
        className={cn(
          "h-11 w-full flex-row items-center justify-between rounded-lg border border-gray-300 bg-white px-3.5 dark:border-zinc-700 dark:bg-zinc-900",
          disabled && "opacity-50",
          className,
        )}
      >
        <Text
          numberOfLines={1}
          className={cn(
            "flex-1 pr-2 text-sm",
            selected ? "text-foreground" : "text-muted-foreground",
          )}
        >
          {selected ? selected.label : placeholder}
        </Text>
        <ChevronDown size={16} color={isDark ? "#a1a1aa" : "#71717a"} />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable
          className="flex-1 justify-end bg-black/45"
          onPress={() => setOpen(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={{ paddingBottom: Math.max(insets.bottom, 16) }}
            className="max-h-[75%] rounded-t-2xl border-t border-border bg-card pt-4"
          >
            <View className="mb-3 flex-row items-center justify-between px-5">
              <Text className="text-base font-semibold text-foreground">
                {title}
              </Text>
              <Pressable
                hitSlop={8}
                onPress={() => setOpen(false)}
                className="rounded-lg p-1.5"
              >
                <X size={18} color={isDark ? "#a1a1aa" : "#71717a"} />
              </Pressable>
            </View>

            {searchable && (
              <View className="mb-3 px-5">
                <View className="relative justify-center">
                  <View className="absolute left-3 z-10">
                    <Search size={16} color={isDark ? "#71717a" : "#9ca3af"} />
                  </View>
                  <Input
                    value={query}
                    onChangeText={setQuery}
                    placeholder="Cari..."
                    className="h-10 pl-9"
                  />
                </View>
              </View>
            )}

            <FlatList
              data={filtered}
              keyExtractor={(item) => item.value}
              keyboardShouldPersistTaps="handled"
              contentContainerClassName="px-3 pb-2"
              ListEmptyComponent={
                <Text className="py-8 text-center text-sm text-muted-foreground">
                  Tidak ada opsi
                </Text>
              }
              renderItem={({ item }) => {
                const isSelected = item.value === value;
                return (
                  <Pressable
                    onPress={() => {
                      onValueChange(item.value);
                      setOpen(false);
                    }}
                    className={cn(
                      "mb-1 flex-row items-center justify-between rounded-xl px-3.5 py-3",
                      isSelected
                        ? "bg-emerald-50 dark:bg-emerald-950/50"
                        : "active:bg-muted",
                    )}
                  >
                    <View className="min-w-0 flex-1 pr-3">
                      <View className="flex-row items-center gap-2">
                        {item.badge ? (
                          <Text className="w-10 text-xs font-semibold uppercase text-muted-foreground">
                            {item.badge}
                          </Text>
                        ) : null}
                        <Text
                          numberOfLines={1}
                          className={cn(
                            "flex-1 text-sm",
                            isSelected
                              ? "font-semibold text-emerald-700 dark:text-emerald-300"
                              : "text-foreground",
                          )}
                        >
                          {item.label}
                        </Text>
                      </View>
                      {item.sublabel ? (
                        <Text
                          numberOfLines={1}
                          className="mt-0.5 text-xs text-muted-foreground"
                        >
                          {item.sublabel}
                        </Text>
                      ) : null}
                    </View>
                    {isSelected && <Check size={16} color="#059669" />}
                  </Pressable>
                );
              }}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}
