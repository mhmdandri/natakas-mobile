import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  Text,
  View,
} from "react-native";
import { CalendarRange, X } from "lucide-react-native";
import { PeriodStartDayPicker } from "@/components/period/PeriodStartDayPicker";
import {
  computePeriodPreview,
  normalizePeriodStartDay,
} from "@/lib/periodHelpers";
import { usePreferences } from "@/providers/PreferencesProvider";

type PeriodSettingsDialogProps = {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  initialStartDay?: number | null;
  isSaving?: boolean;
  onSave: (startDay: number) => Promise<boolean | void> | void;
};

function PeriodSettingsForm({
  initialStartDay,
  isSaving,
  onCancel,
  onSave,
}: {
  initialStartDay: number;
  isSaving: boolean;
  onCancel: () => void;
  onSave: (startDay: number) => Promise<boolean | void> | void;
}) {
  const [startDay, setStartDay] = useState<number>(initialStartDay);

  const currentPreview = useMemo(
    () => computePeriodPreview(startDay, new Date(), 0),
    [startDay],
  );
  const prevPreview = useMemo(
    () => computePeriodPreview(startDay, new Date(), -1),
    [startDay],
  );

  return (
    <View className="gap-4">
      <View className="gap-2">
        <Text className="text-sm font-medium text-foreground">
          Tanggal Mulai
        </Text>
        <PeriodStartDayPicker
          value={startDay}
          onChange={setStartDay}
          disabled={isSaving}
        />
      </View>

      <View className="gap-1.5 rounded-lg border border-border/80 bg-muted/40 p-3.5">
        <View className="flex-row items-center gap-1.5">
          <CalendarRange size={14} color="#059669" />
          <Text className="text-xs font-medium text-foreground">
            Pratinjau Siklus
          </Text>
        </View>
        <View className="flex-row items-center justify-between gap-2">
          <Text className="text-xs text-muted-foreground">Periode aktif</Text>
          <Text className="text-xs font-semibold text-foreground">
            {currentPreview.label}
          </Text>
        </View>
        <View className="flex-row items-center justify-between gap-2">
          <Text className="text-xs text-muted-foreground">
            Periode sebelumnya
          </Text>
          <Text className="text-xs text-muted-foreground">
            {prevPreview.label}
          </Text>
        </View>
        {startDay >= 29 && (
          <Text className="pt-1 text-[11px] leading-relaxed text-muted-foreground">
            Untuk bulan lebih pendek (mis. Februari), tanggal mulai otomatis
            menyesuaikan hari terakhir bulan tersebut agar tidak tumpang tindih.
          </Text>
        )}
      </View>

      <View className="flex-row justify-end gap-2">
        <Pressable
          disabled={isSaving}
          onPress={onCancel}
          className="rounded-lg border border-border px-4 py-2.5 active:bg-muted disabled:opacity-50"
        >
          <Text className="text-xs font-medium text-foreground">Batal</Text>
        </Pressable>
        <Pressable
          disabled={isSaving}
          onPress={() => void onSave(startDay)}
          className="flex-row items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2.5 active:bg-emerald-700 disabled:opacity-50"
        >
          {isSaving && <ActivityIndicator size="small" color="#ffffff" />}
          <Text className="text-xs font-semibold text-white">
            Simpan Periode
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

export function PeriodSettingsDialog({
  open,
  onClose,
  title = "Atur Periode Bulanan",
  description = "Pilih tanggal mulai siklus bulanan Anda (mis. tanggal gajian 25 atau 26).",
  initialStartDay = 1,
  isSaving = false,
  onSave,
}: PeriodSettingsDialogProps) {
  const { isDark } = usePreferences();
  const normalized = normalizePeriodStartDay(initialStartDay);
  const mutedColor = isDark ? "#a1a1aa" : "#71717a";

  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!isSaving) onClose();
      }}
    >
      <Pressable
        className="flex-1 items-center justify-center bg-black/55 px-5"
        onPress={() => {
          if (!isSaving) onClose();
        }}
      >
        <Pressable
          onPress={(e) => e.stopPropagation()}
          className="w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-2xl"
        >
          <View className="mb-4 flex-row items-start justify-between gap-2">
            <View className="flex-1">
              <Text className="text-base font-semibold text-foreground">
                {title}
              </Text>
              {description ? (
                <Text className="mt-1 text-xs text-muted-foreground">
                  {description}
                </Text>
              ) : null}
            </View>
            <Pressable
              hitSlop={8}
              disabled={isSaving}
              onPress={onClose}
              className="rounded-lg p-1"
            >
              <X size={18} color={mutedColor} />
            </Pressable>
          </View>

          {open && (
            <PeriodSettingsForm
              key={normalized}
              initialStartDay={normalized}
              isSaving={isSaving}
              onCancel={onClose}
              onSave={onSave}
            />
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}
