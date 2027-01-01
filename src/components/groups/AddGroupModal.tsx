import { useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  View,
} from "react-native";
import { CalendarRange, X } from "lucide-react-native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PeriodStartDayPicker } from "@/components/period/PeriodStartDayPicker";
import { GROUP_PRESET_TYPES } from "@/lib/groupHelpers";
import {
  computePeriodPreview,
  normalizePeriodStartDay,
} from "@/lib/periodHelpers";
import { usePreferences } from "@/providers/PreferencesProvider";
import type { GroupPayload } from "@/types/group";

type AddGroupModalProps = {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: GroupPayload) => Promise<boolean | void> | void;
  initialData?: GroupPayload | null;
  mode?: "create" | "edit";
  isLoading?: boolean;
};

function AddGroupForm({
  onClose,
  onSubmit,
  initialData,
  mode = "create",
  isLoading = false,
}: Omit<AddGroupModalProps, "open">) {
  const { isDark } = usePreferences();
  const [name, setName] = useState(initialData?.name ?? "");
  const [type, setType] = useState(initialData?.type ?? "Keluarga");
  const [periodStartDay, setPeriodStartDay] = useState<number>(
    normalizePeriodStartDay(initialData?.period_start_day),
  );
  const periodPreview = useMemo(
    () => computePeriodPreview(periodStartDay),
    [periodStartDay],
  );

  const handleSubmit = async () => {
    const trimmedName = name.trim();
    const trimmedType = type.trim();
    if (!trimmedName || !trimmedType || isLoading) return;
    await onSubmit({
      name: trimmedName,
      type: trimmedType,
      period_start_day: periodStartDay,
    });
  };

  return (
    <View className="w-full max-w-md rounded-xl border border-border bg-card p-5 shadow-xl">
      <View className="mb-4 flex-row items-center justify-between">
        <Text className="text-lg font-semibold text-foreground">
          {mode === "edit" ? "Edit Grup" : "Buat Grup Baru"}
        </Text>
        <Pressable
          hitSlop={8}
          disabled={isLoading}
          onPress={onClose}
          className="p-1"
        >
          <X size={18} color={isDark ? "#a1a1aa" : "#71717a"} />
        </Pressable>
      </View>

      <View className="gap-4">
        <View className="gap-1.5">
          <Text className="text-sm text-muted-foreground">Nama Grup</Text>
          <Input
            value={name}
            onChangeText={setName}
            placeholder="Contoh: Liburan Bali 2026"
            editable={!isLoading}
          />
        </View>

        <View className="gap-1.5">
          <Text className="text-sm text-muted-foreground">Tipe Grup</Text>
          <Input
            value={type}
            onChangeText={setType}
            placeholder="Contoh: Keluarga, Liburan, Proyek"
            editable={!isLoading}
          />
          <View className="flex-row flex-wrap gap-1.5 pt-1">
            {GROUP_PRESET_TYPES.map((preset) => {
              const active = type === preset;
              return (
                <Pressable
                  key={preset}
                  disabled={isLoading}
                  onPress={() => setType(preset)}
                  className={`rounded-full border px-2.5 py-1 ${
                    active
                      ? "border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60"
                      : "border-border bg-transparent"
                  }`}
                >
                  <Text
                    className={`text-xs ${
                      active
                        ? "font-medium text-emerald-700 dark:text-emerald-300"
                        : "text-muted-foreground"
                    }`}
                  >
                    {preset}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View className="gap-1.5">
          <Text className="text-sm text-muted-foreground">
            Tanggal Mulai Periode Bulanan
          </Text>
          <PeriodStartDayPicker
            value={periodStartDay}
            onChange={setPeriodStartDay}
            disabled={isLoading}
          />
          <View className="flex-row items-center gap-1.5 pt-0.5">
            <CalendarRange size={13} color="#059669" />
            <Text className="flex-1 text-xs text-muted-foreground">
              Periode aktif:{" "}
              <Text className="font-medium text-foreground">
                {periodPreview.label}
              </Text>
            </Text>
          </View>
        </View>

        <View className="flex-row gap-2.5 pt-2">
          <Button
            variant="outline"
            label="Batal"
            onPress={onClose}
            disabled={isLoading}
            className="flex-1"
          />
          <Button
            label={mode === "edit" ? "Simpan Perubahan" : "Buat Grup"}
            onPress={() => void handleSubmit()}
            loading={isLoading}
            disabled={!name.trim() || !type.trim()}
            className="flex-1"
          />
        </View>
      </View>
    </View>
  );
}

export function AddGroupModal(props: AddGroupModalProps) {
  const { open, onClose, isLoading = false } = props;
  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!isLoading) onClose();
      }}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1 items-center justify-center bg-black/50 px-5"
      >
        {open && (
          <AddGroupForm
            key={`${props.mode ?? "create"}-${props.initialData?.name ?? ""}-${props.initialData?.period_start_day ?? 1}`}
            {...props}
          />
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
}
