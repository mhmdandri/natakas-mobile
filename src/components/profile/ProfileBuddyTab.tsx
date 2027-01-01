import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Svg, { Circle, Ellipse, Path, Rect } from "react-native-svg";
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
  type BuddyReactionId,
} from "@/types/buddy";

type StepperItem = {
  id: string | boolean;
  label: string;
  light?: string;
  mid?: string;
  dark?: string;
  main?: string;
};

type StepperDef = {
  key: keyof Omit<BuddyConfig, "name">;
  category: string;
  items: StepperItem[];
  type: "icon" | "bodySwatch" | "accentSwatch";
};

const STEPPERS: StepperDef[] = [
  { key: "hat", category: "Topi / Hiasan", items: BUDDY_HATS, type: "icon" },
  { key: "hair", category: "Rambut", items: BUDDY_HAIRS, type: "icon" },
  {
    key: "outfit",
    category: "Baju / Outfit",
    items: BUDDY_OUTFITS,
    type: "icon",
  },
  {
    key: "bodyColor",
    category: "Warna Badan",
    items: BUDDY_BODY_COLORS,
    type: "bodySwatch",
  },
  {
    key: "accentColor",
    category: "Warna Aksesori",
    items: BUDDY_ACCENT_COLORS,
    type: "accentSwatch",
  },
  {
    key: "lashes",
    category: "Bulu Mata",
    items: [
      { id: false, label: "Mati" },
      { id: true, label: "Nyala" },
    ],
    type: "icon",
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

function renderSlotIcon(
  stepper: StepperDef,
  item: StepperItem,
  accentColorId: BuddyConfig["accentColor"],
  strokeColor: string,
) {
  const ac =
    BUDDY_ACCENT_COLORS.find((c) => c.id === accentColorId) ??
    BUDDY_ACCENT_COLORS[0];

  if (stepper.type === "bodySwatch") {
    return (
      <View
        className="h-6 w-6 rounded-full border border-black/15"
        style={{ backgroundColor: item.mid ?? "#f0dcc2" }}
      />
    );
  }
  if (stepper.type === "accentSwatch") {
    return (
      <View
        className="h-6 w-6 rounded-full border border-black/15"
        style={{ backgroundColor: item.main ?? "#10b981" }}
      />
    );
  }
  if (item.id === "none" || item.id === false) {
    return (
      <Svg width={22} height={22} viewBox="0 0 24 24">
        <Circle
          cx="12"
          cy="12"
          r="8"
          stroke={strokeColor}
          strokeWidth="2"
          opacity={0.4}
          fill="none"
        />
        <Path
          d="M8 16l8-8"
          stroke={strokeColor}
          strokeWidth="2"
          strokeLinecap="round"
          opacity={0.4}
        />
      </Svg>
    );
  }

  const id = String(item.id);
  return (
    <Svg width={26} height={26} viewBox="0 0 24 24">
      {id === "beanie" && (
        <>
          <Path d="M5 14a7 7 0 0 1 14 0" fill={ac.main} />
          <Rect x="4" y="13" width="16" height="4" rx="2" fill={ac.dark} />
          <Circle cx="12" cy="5.5" r="2" fill={ac.light} />
        </>
      )}
      {id === "cap" && (
        <>
          <Path d="M5 15a7 7 0 0 1 13-2" fill={ac.main} />
          <Path
            d="M4 14h16a1.5 1.5 0 0 1 0 3H5a1 1 0 0 1-1-3Z"
            fill={ac.dark}
          />
        </>
      )}
      {id === "bucket" && (
        <>
          <Path d="M7 13l1.5-6h7L17 13Z" fill={ac.main} />
          <Ellipse cx="12" cy="14" rx="9" ry="3" fill={ac.dark} />
        </>
      )}
      {id === "crown" && (
        <Path
          d="M4 17l1-9 4.5 4L12 6l2.5 6L19 8l1 9Z"
          fill="#f59e0b"
          stroke="#b45309"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      )}
      {id === "bow" && (
        <>
          <Path
            d="M12 12c-3-4-7-4-7 0s4 4 7 0Zm0 0c3-4 7-4 7 0s-4 4-7 0Z"
            fill={ac.main}
          />
          <Circle cx="12" cy="12" r="2.2" fill={ac.dark} />
        </>
      )}
      {id === "flower" && (
        <>
          <Circle cx="12" cy="7.5" r="3" fill={ac.light} />
          <Circle cx="16.2" cy="10.6" r="3" fill={ac.light} />
          <Circle cx="14.6" cy="15.5" r="3" fill={ac.light} />
          <Circle cx="9.4" cy="15.5" r="3" fill={ac.light} />
          <Circle cx="7.8" cy="10.6" r="3" fill={ac.light} />
          <Circle cx="12" cy="12" r="3" fill="#fbbf24" />
        </>
      )}
      {id === "tuft" && (
        <Path d="M9 17c-2-5 1-10 3-5 2-6 6-3 3 5Z" fill={ac.hair} />
      )}
      {id === "bangs" && (
        <Path
          d="M4 16c0-6 3.5-10 8-10s8 4 8 10c-2-2-4-2-5.5 0-1.5-2-3.5-2-5 0-1.5-2-3.5-2-5.5 0Z"
          fill={ac.hair}
        />
      )}
      {id === "fluffy" && (
        <>
          <Circle cx="8" cy="13" r="4" fill={ac.hair} />
          <Circle cx="12" cy="10" r="4.5" fill={ac.hair} />
          <Circle cx="16" cy="13" r="4" fill={ac.hair} />
        </>
      )}
      {id === "afro" && (
        <>
          <Circle cx="7.5" cy="13" r="4.5" fill={ac.hair} />
          <Circle cx="16.5" cy="13" r="4.5" fill={ac.hair} />
          <Circle cx="10" cy="8.5" r="4.5" fill={ac.hair} />
          <Circle cx="14" cy="8.5" r="4.5" fill={ac.hair} />
          <Circle cx="12" cy="12" r="5" fill={ac.hair} />
        </>
      )}
      {id === "sprout" && (
        <>
          <Path
            d="M12 18v-7"
            stroke="#059669"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <Path d="M12 11C8 10 6 6 9 5s4 3 3 6Z" fill="#34d399" />
          <Path d="M12 10c4-1 6-5 3-6s-4 3-3 6Z" fill="#10b981" />
        </>
      )}
      {id === "pigtails" && (
        <>
          <Circle cx="6.5" cy="13" r="3.5" fill={ac.hair} />
          <Circle cx="17.5" cy="13" r="3.5" fill={ac.hair} />
          <Path d="M7.5 11a4.5 4.5 0 0 1 9 0Z" fill={ac.hair} />
          <Circle cx="7.5" cy="10.5" r="1.4" fill={ac.main} />
          <Circle cx="16.5" cy="10.5" r="1.4" fill={ac.main} />
        </>
      )}
      {id === "ponytail" && (
        <>
          <Path
            d="M5 17a6.5 6.5 0 0 1 11-4.5c2.5-.5 4 2 3.5 5.5-1 .5-2-.5-2-2a5 5 0 0 0-3-3.5v4.5Z"
            fill={ac.hair}
          />
          <Circle cx="15.5" cy="9.5" r="1.6" fill={ac.main} />
        </>
      )}
      {id === "bun" && (
        <>
          <Circle cx="12" cy="7.5" r="3.5" fill={ac.hair} />
          <Path d="M5 17a7 7 0 0 1 14 0Z" fill={ac.hair} />
          <Path
            d="M9 10.5q3 1.5 6 0"
            stroke={ac.main}
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
          />
        </>
      )}
      {id === "bob" && (
        <Path
          d="M5 18v-6a7 7 0 0 1 14 0v6h-2v-3a5 5 0 0 0-10 0v3Z"
          fill={ac.hair}
        />
      )}
      {id === "hoodie" && (
        <>
          <Path d="M5 19v-8a7 7 0 0 1 14 0v8Z" fill={ac.main} />
          <Path
            d="M10 10v6M14 10v6"
            stroke="#fff"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </>
      )}
      {id === "scarf" && (
        <>
          <Rect x="4" y="9" width="16" height="5" rx="2.5" fill={ac.main} />
          <Rect x="13" y="12" width="4" height="7" rx="1.5" fill={ac.dark} />
        </>
      )}
      {id === "sweater" && (
        <>
          <Rect x="5" y="7" width="14" height="12" rx="4" fill={ac.main} />
          <Path d="M5 13h14" stroke="#fff" strokeWidth="2" opacity={0.35} />
        </>
      )}
      {id === "vest" && (
        <>
          <Path d="M5 19V8l5 1 2 7 2-7 5-1v11Z" fill={ac.main} />
          <Circle cx="12" cy="11" r="1.6" fill={ac.dark} />
        </>
      )}
      {id === "dress" && (
        <>
          <Path d="M8 7h8l3 12H5Z" fill={ac.main} />
          <Path
            d="M8.5 7Q12 10.5 15.5 7"
            stroke="#fff"
            strokeWidth="2.2"
            fill="none"
          />
        </>
      )}
      {id === "cardigan" && (
        <>
          <Rect
            x="5"
            y="7"
            width="14"
            height="12"
            rx="3"
            fill="#fff8f5"
            stroke={ac.main}
            strokeWidth="2.5"
          />
          <Path d="M10 7v12M14 7v12" stroke={ac.main} strokeWidth="2.5" />
        </>
      )}
      {id === "true" && (
        <>
          <Path
            d="M6 14q6-6 12 0"
            stroke={strokeColor}
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
          />
          <Path
            d="M8 10.5L6.5 8M12 9V6.5M16 10.5L17.5 8"
            stroke={strokeColor}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </>
      )}
    </Svg>
  );
}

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
  const [previewReaction, setPreviewReaction] = useState<BuddyReactionId>(null);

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

  const handlePreviewReaction = (type: "income" | "expense") => {
    setPreviewReaction(type);
    setTimeout(() => setPreviewReaction(null), 1600);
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
      toastSuccess(`${payload.name} berhasil disimpan!`);
    } catch (e) {
      toastError(getErrorMessage(e, "Gagal menyimpan pengaturan buddy."));
    }
  };

  return (
    <View className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
      {/* Preview Section */}
      <View className="items-center border-b border-border px-4 py-6">
        <View className="mb-4 rounded-full border border-dashed border-border px-3 py-1">
          <Text className="text-xs text-muted-foreground">
            Tampil otomatis di navigasi &amp; Nata AI
          </Text>
        </View>

        <View
          style={{
            width: 176,
            height: 176,
            borderRadius: 88,
            padding: 5,
            backgroundColor: moodMeta.color,
            shadowColor: moodMeta.color,
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.45,
            shadowRadius: 18,
            elevation: 8,
          }}
        >
          <View className="flex-1 items-center justify-end overflow-hidden rounded-full bg-card">
            <NataBuddyAvatar
              config={draft}
              mood={previewMood}
              reaction={previewReaction}
              size={166}
              tight
            />
          </View>
        </View>

        <View className="-mt-3.5 rounded-full border border-border bg-card px-4 py-1 shadow-md">
          <Text className="text-sm font-bold text-foreground">
            {draft.name.trim() || "Nata"}
          </Text>
        </View>

        <View className="mt-4 w-full items-center rounded-2xl border border-border bg-background/60 px-4 py-3">
          <View
            className="mb-1 rounded-full px-2.5 py-0.5"
            style={{ backgroundColor: `${moodMeta.color}28` }}
          >
            <Text
              className="text-[10px] font-bold uppercase tracking-wider"
              style={{ color: moodMeta.color }}
            >
              {moodMeta.tag}
            </Text>
          </View>
          <Text className="text-center text-xs text-muted-foreground">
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

        {/* Reaction Test Buttons matching web ProfileBuddyTab */}
        <View className="mt-3 flex-row flex-wrap justify-center gap-2 border-t border-dashed border-border pt-3">
          <Pressable
            onPress={() => handlePreviewReaction("income")}
            className="rounded-full border border-border bg-background/60 px-3 py-1.5 active:border-emerald-500"
          >
            <Text className="text-xs font-semibold text-foreground">
              ↗ Tes +Pemasukan
            </Text>
          </Pressable>
          <Pressable
            onPress={() => handlePreviewReaction("expense")}
            className="rounded-full border border-border bg-background/60 px-3 py-1.5 active:border-red-500"
          >
            <Text className="text-xs font-semibold text-foreground">
              ↘ Tes -Pengeluaran
            </Text>
          </Pressable>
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
                className="flex-row items-center justify-between rounded-2xl border border-border bg-background/60 p-2 pl-2.5"
              >
                <View className="min-w-0 flex-1 flex-row items-center gap-2.5 pr-2">
                  <View className="h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-card">
                    {renderSlotIcon(s, item, draft.accentColor, iconColor)}
                  </View>
                  <View className="min-w-0 flex-1">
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
                </View>

                <View className="flex-row items-center gap-1.5">
                  <Pressable
                    onPress={() => handleStep(s, -1)}
                    accessibilityLabel={`${s.category} sebelumnya`}
                    className="h-9 w-8 items-center justify-center rounded-xl border border-border bg-card active:bg-muted"
                  >
                    <ChevronLeft size={16} color={iconColor} />
                  </Pressable>
                  <Pressable
                    onPress={() => handleStep(s, 1)}
                    accessibilityLabel={`${s.category} berikutnya`}
                    className="h-9 w-8 items-center justify-center rounded-xl border border-border bg-card active:bg-muted"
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
          className="mt-2 w-full rounded-full"
        >
          <Save size={15} color="#ffffff" />
          <Text className="text-sm font-semibold text-white">
            {updateProfile.isPending
              ? "Menyimpan..."
              : "Simpan Pengaturan Buddy"}
          </Text>
        </Button>
      </View>
    </View>
  );
}
