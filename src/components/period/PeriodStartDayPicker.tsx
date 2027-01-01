import { useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { Calendar as CalendarIcon, X } from "lucide-react-native";
import {
  normalizePeriodStartDay,
  PERIOD_QUICK_PRESET_DAYS,
} from "@/lib/periodHelpers";
import { usePreferences } from "@/providers/PreferencesProvider";
import { cn } from "@/lib/utils";

type PeriodStartDayPickerProps = {
  value: number;
  onChange: (day: number) => void;
  disabled?: boolean;
  className?: string;
};

const DAYS_1_TO_31 = Array.from({ length: 31 }, (_, i) => i + 1);

export function PeriodStartDayPicker({
  value,
  onChange,
  disabled = false,
  className,
}: PeriodStartDayPickerProps) {
  const { isDark } = usePreferences();
  const [open, setOpen] = useState(false);

  const normalizedDay = normalizePeriodStartDay(value);
  const mutedColor = isDark ? "#a1a1aa" : "#71717a";

  const handleSelect = (day: number) => {
    onChange(normalizePeriodStartDay(day));
    setOpen(false);
  };

  return (
    <>
      <Pressable
        disabled={disabled}
        onPress={() => setOpen(true)}
        className={cn(
          "flex-row items-center justify-between rounded-lg border border-border bg-background px-3 py-2.5 active:bg-muted",
          disabled && "opacity-50",
          className,
        )}
      >
        <Text numberOfLines={1} className="flex-1 text-sm text-foreground">
          Setiap tanggal{" "}
          <Text className="font-semibold text-foreground">{normalizedDay}</Text>
          {normalizedDay === 1 ? (
            <Text className="text-muted-foreground"> (Default)</Text>
          ) : null}
        </Text>
        <CalendarIcon size={16} color={mutedColor} />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable
          className="flex-1 items-center justify-center bg-black/55 px-5"
          onPress={() => setOpen(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-border bg-card p-5 shadow-2xl"
          >
            <View className="mb-3 flex-row items-center justify-between">
              <Text className="text-base font-semibold text-foreground">
                Pilih Tanggal Mulai
              </Text>
              <Pressable
                hitSlop={8}
                onPress={() => setOpen(false)}
                className="rounded-lg p-1"
              >
                <X size={18} color={mutedColor} />
              </Pressable>
            </View>

            {/* Quick Presets */}
            <View className="mb-3 flex-row flex-wrap gap-1.5">
              {PERIOD_QUICK_PRESET_DAYS.map((d) => {
                const active = normalizedDay === d;
                return (
                  <Pressable
                    key={d}
                    onPress={() => handleSelect(d)}
                    className={`rounded-full border px-2.5 py-1 ${
                      active
                        ? "border-emerald-600 bg-emerald-600"
                        : "border-border bg-background"
                    }`}
                  >
                    <Text
                      className={`text-xs font-medium ${
                        active ? "text-white" : "text-muted-foreground"
                      }`}
                    >
                      Tgl {d}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* 1..31 Grid */}
            <View className="flex-row flex-wrap gap-1.5">
              {DAYS_1_TO_31.map((day) => {
                const active = normalizedDay === day;
                return (
                  <Pressable
                    key={day}
                    onPress={() => handleSelect(day)}
                    style={{ width: "12.5%" }}
                    className={`h-9 items-center justify-center rounded-lg border ${
                      active
                        ? "border-emerald-600 bg-emerald-600"
                        : "border-border/70 bg-background active:bg-muted"
                    }`}
                  >
                    <Text
                      className={`text-xs font-medium ${
                        active ? "text-white" : "text-foreground"
                      }`}
                    >
                      {day}
                    </Text>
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
