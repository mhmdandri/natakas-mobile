import { Modal, Pressable, Text, View } from "react-native";
import { X } from "lucide-react-native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { SelectField } from "@/components/ui/SelectModal";
import { computePeriodPreview } from "@/lib/periodHelpers";
import { usePreferences } from "@/providers/PreferencesProvider";
import type { Scope } from "@/types/account";

type TransactionDateFilterDialogProps = {
  open: boolean;
  onClose: () => void;
  startDate: string;
  endDate: string;
  onStartDateChange: (value: string) => void;
  onEndDateChange: (value: string) => void;
  scope?: "all" | Scope;
  onScopeChange?: (value: "all" | Scope) => void;
  onApply: () => void;
  onReset: () => void;
  isRangeInvalid: boolean;
  isRefreshing?: boolean;
  periodStartDay?: number;
};

export function TransactionDateFilterDialog({
  open,
  onClose,
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  scope = "all",
  onScopeChange,
  onApply,
  onReset,
  isRangeInvalid,
  isRefreshing = false,
  periodStartDay = 1,
}: TransactionDateFilterDialogProps) {
  const { isDark } = usePreferences();
  const showScope = Boolean(onScopeChange);

  const applyQuick = (offset: number) => {
    const preview = computePeriodPreview(periodStartDay, new Date(), offset);
    onStartDateChange(preview.start_date);
    onEndDateChange(preview.end_date);
  };

  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable
        className="flex-1 items-center justify-center bg-black/50 px-5"
        onPress={onClose}
      >
        <Pressable
          onPress={(e) => e.stopPropagation()}
          className="w-full max-w-md rounded-xl border border-border bg-card p-5 shadow-xl"
        >
          <View className="flex-row items-start justify-between gap-2">
            <View className="flex-1">
              <Text className="text-base font-semibold text-foreground">
                {showScope ? "Filter Transaksi" : "Filter Tanggal"}
              </Text>
              <Text className="mt-1 text-xs text-muted-foreground">
                {showScope
                  ? "Pilih tipe transaksi dan/atau rentang tanggal untuk memfilter transaksi"
                  : "Pilih rentang tanggal untuk memfilter transaksi"}
              </Text>
            </View>
            <Pressable hitSlop={8} onPress={onClose} className="p-1">
              <X size={18} color={isDark ? "#a1a1aa" : "#71717a"} />
            </Pressable>
          </View>

          <View className="mt-4 gap-3.5">
            {onScopeChange && (
              <View className="gap-1.5">
                <Text className="text-xs font-medium text-foreground">
                  Tipe Transaksi
                </Text>
                <SelectField
                  title="Tipe Transaksi"
                  value={scope}
                  onValueChange={(v) => onScopeChange(v as "all" | Scope)}
                  disabled={isRefreshing}
                  options={[
                    { value: "all", label: "Semua" },
                    { value: "personal", label: "Pribadi" },
                    { value: "group", label: "Grup" },
                  ]}
                />
              </View>
            )}

            <View className="flex-row gap-2">
              <Button
                variant="outline"
                size="sm"
                label="Periode Ini"
                onPress={() => applyQuick(0)}
                className="flex-1"
              />
              <Button
                variant="outline"
                size="sm"
                label="Periode Lalu"
                onPress={() => applyQuick(-1)}
                className="flex-1"
              />
            </View>

            <View className="gap-1.5">
              <Text className="text-xs font-medium text-foreground">
                Tanggal mulai (YYYY-MM-DD)
              </Text>
              <Input
                value={startDate}
                onChangeText={onStartDateChange}
                placeholder="2026-01-01"
                autoCapitalize="none"
                editable={!isRefreshing}
              />
            </View>

            <View className="gap-1.5">
              <Text className="text-xs font-medium text-foreground">
                Tanggal akhir (YYYY-MM-DD)
              </Text>
              <Input
                value={endDate}
                onChangeText={onEndDateChange}
                placeholder="2026-01-31"
                autoCapitalize="none"
                editable={!isRefreshing}
              />
            </View>

            {isRangeInvalid && (
              <Text className="text-xs text-red-600 dark:text-red-400">
                Tanggal akhir tidak boleh sebelum tanggal mulai.
              </Text>
            )}
          </View>

          <View className="mt-5 flex-row gap-2">
            <Button
              variant="ghost"
              size="sm"
              label="Batal"
              onPress={onClose}
              disabled={isRefreshing}
            />
            <Button
              variant="outline"
              size="sm"
              label="Reset"
              onPress={onReset}
              disabled={isRefreshing}
              className="flex-1"
            />
            <Button
              size="sm"
              label="Terapkan"
              onPress={onApply}
              disabled={isRefreshing || isRangeInvalid}
              className="flex-1"
            />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
