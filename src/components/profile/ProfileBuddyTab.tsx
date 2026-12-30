import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Save,
  Shuffle,
} from "lucide-react-native";
import { NataBuddyAvatar } from "@/components/buddy/NataBuddyAvatar";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/providers/AuthProvider";
import { usePreferences } from "@/providers/PreferencesProvider";
import { useToast } from "@/providers/ToastProvider";
import { useUpdateProfile } from "@/hooks/useProfileMutations";
import { getErrorMessage } from "@/lib/api";
import {
  BUDDY_ACCENT_COLORS,
  BUDDY_BODY_COLORS,
  BUDDY_HATS,
  BUDDY_HAIRS,
  BUDDY_MOOD_META,
  BUDDY_OUTFITS,
  DEFAULT_BUDDY_CONFIG,
  parseBuddyConfig,
  type BuddyConfig,
  type BuddyMoodId,
} from "@/types/buddy";

type StepperItem = {
  id: string | boolean;
  label: string;
};

type StepperDef = {
  key: keyof Omit<BuddyConfig, "name">;
  category: string;
  items: StepperItem[];
};

const STEPPERS: StepperDef[] = [
  { key: "hat", category: "Topi / Hiasan", items: BUDDY_HATS },
  { key: "hair", category: "Rambut", items: BUDDY_HAIRS },
  { key: "outfit", category: "Baju / Outfit", items: BUDDY_OUTFITS },
  { key: "bodyColor", category: "Warna Badan", items: BUDDY_BODY_COLORS },
  { key: "accentColor", category: "Warna Aksesori", items: BUDDY_ACCENT_COLORS },
  {
    key: "lashes",
    category: "Bulu Mata",
    items: [
      { id: false, label: "Mati" },
      { id: true, label: "Nyala" },
    ],
  },
];

const MOODS: BuddyMoodId[] = [
  "idle",
  "happy",
  "balanced",
  "worried",
  "alert",
  "sleepy",
];

export function ProfileBuddyTab() {
  const { user } = useAuth();
  const { isDark } = usePreferences();
  const { toastError, toastSuccess } = useToast();
  const updateProfile = useUpdateProfile();

  const rawConfig = user?.userProfile?.buddyConfig;
  const savedConfig = parseBuddyConfig(rawConfig);
  const [prevRawConfig, setPrevRawConfig] = useState(rawConfig);
  const [draft, setDraft] = useState<BuddyConfig>(savedConfig);
  const [previewMood, setPreviewMood] = useState<BuddyMoodId>("happy");

  if (rawConfig !== prevRawConfig) {
    setPrevRawConfig(rawConfig);
    setDraft(savedConfig);
  }

  const isDirty = JSON.stringify(draft) !== JSON.stringify(savedConfig);
  const moodMeta = BUDDY_MOOD_META[previewMood];
  const iconColor = isDark ? "#e4e4e7" : "#27272a";

  const handleStep = (stepper: StepperDef, dir: -1 | 1) => {
    const cur = stepper.items.findIndex((i) => i.id === draft[stepper.key]);
    const nextIdx = (cur + dir + stepper.items.length) % stepper.items.length;
    setDraft((prev) => ({
      ...prev,
      [stepper.key]: stepper.items[nextIdx].id,
    }));
  };

  const handleRandomize = () => {
    const pick = <T extends string>(arr: { id: T }[]): T =>
      arr[Math.floor(Math.random() * arr.length)].id;
    setDraft((prev) => ({
      ...prev,
      bodyColor: pick(BUDDY_BODY_COLORS),
      accentColor: pick(BUDDY_ACCENT_COLORS),
      hair: pick(BUDDY_HAIRS),
      outfit: pick(BUDDY_OUTFITS),
      hat: pick(BUDDY_HATS),
      lashes: Math.random() > 0.5,
    }));
  };

  const handleSave = async () => {
    if (updateProfile.isPending) return;
    const payload: BuddyConfig = {
      ...draft,
      name: draft.name.trim() || DEFAULT_BUDDY_CONFIG.name,
    };
    try {
      await updateProfile.mutateAsync({
        buddy_config: JSON.stringify(payload),
      });
      toastSuccess(`${payload.name} berhasil disimpan & tersinkron!`);
    } catch (e) {
      toastError(getErrorMessage(e, "Gagal menyimpan pengaturan buddy."));
    }
  };

  return (
    <View className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      {/* Preview Section */}
      <View className="items-center border-b border-border px-4 py-6">
        <Text className="mb-4 text-xs text-muted-foreground">
          Tampil otomatis di header Dashboard &amp; Transaksi
        </Text>

        <View
          style={{
            width: 148,
            height: 148,
            borderRadius: 74,
            padding: 4,
            backgroundColor: moodMeta.color,
          }}
        >
          <View className="flex-1 items-center justify-end overflow-hidden rounded-full bg-card">
            <NataBuddyAvatar
              config={draft}
              mood={previewMood}
              size={140}
              tight
            />
          </View>
        </View>

        <View className="-mt-3 rounded-full border border-border bg-card px-4 py-1 shadow-sm">
          <Text className="text-sm font-bold text-foreground">
            {draft.name.trim() || "Nata"}
          </Text>
        </View>

        <View className="mt-4 w-full rounded-xl border border-border bg-background px-3.5 py-2.5">
          <Text
            className="text-center text-[10px] font-bold uppercase tracking-wider"
            style={{ color: moodMeta.color }}
          >
            {moodMeta.tag}
          </Text>
          <Text className="mt-1 text-center text-xs text-muted-foreground">
            {moodMeta.defaultMessage}
          </Text>
        </View>

        <View className="mt-3 flex-row flex-wrap justify-center gap-1.5">
          {MOODS.map((m) => {
            const meta = BUDDY_MOOD_META[m];
            const active = previewMood === m;
            return (
              <Pressable
                key={m}
                onPress={() => setPreviewMood(m)}
                style={active ? { backgroundColor: meta.color } : undefined}
                className={`rounded-full border px-3 py-1 ${
                  active ? "border-transparent" : "border-border bg-background"
                }`}
              >
                <Text
                  className={`text-xs font-semibold ${
                    active ? "text-white" : "text-muted-foreground"
                  }`}
                >
                  {meta.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Stepper Controls */}
      <View className="gap-3 p-4">
        <View className="flex-row items-center justify-between">
          <Text className="text-base font-bold text-foreground">
            Kustomisasi Buddy
          </Text>
          <View className="flex-row gap-2">
            <Pressable
              onPress={handleRandomize}
              className="flex-row items-center gap-1 rounded-full border border-border bg-background px-3 py-1.5 active:opacity-75"
            >
              <Shuffle size={13} color={iconColor} />
              <Text className="text-xs font-medium text-foreground">Acak</Text>
            </Pressable>
            <Pressable
              onPress={() => setDraft({ ...DEFAULT_BUDDY_CONFIG })}
              className="flex-row items-center gap-1 rounded-full border border-border bg-background px-3 py-1.5 active:opacity-75"
            >
              <RotateCcw size={13} color={iconColor} />
              <Text className="text-xs font-medium text-foreground">Reset</Text>
            </Pressable>
          </View>
        </View>

        <View className="gap-1">
          <Text className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Nama Buddy ({draft.name.length}/12)
          </Text>
          <Input
            value={draft.name}
            maxLength={12}
            onChangeText={(v) => setDraft((prev) => ({ ...prev, name: v }))}
            placeholder="Nama asisten..."
          />
        </View>

        <View className="gap-2">
          {STEPPERS.map((s) => {
            const idx = s.items.findIndex((i) => i.id === draft[s.key]);
            const safeIdx = idx >= 0 ? idx : 0;
            const item = s.items[safeIdx];
            return (
              <View
                key={s.key}
                className="flex-row items-center justify-between rounded-xl border border-border bg-background px-3 py-2.5"
              >
                <View className="min-w-0 flex-1 pr-2">
                  <Text className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    {s.category}
                  </Text>
                  <Text
                    numberOfLines={1}
                    className="text-sm font-bold text-foreground"
                  >
                    {item.label}{" "}
                    <Text className="text-xs font-normal text-muted-foreground">
                      {safeIdx + 1}/{s.items.length}
                    </Text>
                  </Text>
                </View>
                <View className="flex-row items-center gap-1.5">
                  <Pressable
                    onPress={() => handleStep(s, -1)}
                    accessibilityLabel={`${s.category} sebelumnya`}
                    className="h-9 w-9 items-center justify-center rounded-xl border border-border bg-card active:bg-muted"
                  >
                    <ChevronLeft size={16} color={iconColor} />
                  </Pressable>
                  <Pressable
                    onPress={() => handleStep(s, 1)}
                    accessibilityLabel={`${s.category} berikutnya`}
                    className="h-9 w-9 items-center justify-center rounded-xl border border-border bg-card active:bg-muted"
                  >
                    <ChevronRight size={16} color={iconColor} />
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>

        <Button
          onPress={() => void handleSave()}
          loading={updateProfile.isPending}
          disabled={!isDirty || updateProfile.isPending}
          className="mt-2 w-full"
        >
          <Save size={15} color="#ffffff" />
          <Text className="text-sm font-semibold text-white">
            {updateProfile.isPending ? "Menyimpan..." : "Simpan Pengaturan Buddy"}
          </Text>
        </Button>
      </View>
    </View>
  );
}
