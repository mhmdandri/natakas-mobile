import type { BuddyAIEmotion } from "@/types/assistant";
import type {
  BuddyIdleMicroId,
  BuddyMoodId,
  BuddyReactionId,
} from "@/types/buddy";

export type AssistantAvatarVisual = {
  mood: BuddyMoodId;
  reaction: BuddyReactionId;
  idleMicro: BuddyIdleMicroId;
};

export function mapAssistantEmotionToAvatar(
  emotion: BuddyAIEmotion | undefined | null,
  fallbackMood: BuddyMoodId,
): AssistantAvatarVisual {
  switch (emotion) {
    case "happy":
      return { mood: "happy", reaction: null, idleMicro: "sparkle-eyes" };
    case "empathetic":
      return { mood: "worried", reaction: null, idleMicro: "tilt" };
    case "cautious":
      return { mood: "alert", reaction: null, idleMicro: null };
    case "confused":
      return { mood: fallbackMood, reaction: "confused", idleMicro: null };
    case "balanced":
      return { mood: "balanced", reaction: null, idleMicro: null };
    default:
      return { mood: fallbackMood, reaction: null, idleMicro: null };
  }
}

export const EMOTION_STATUS_LABEL: Record<BuddyAIEmotion, string> = {
  happy: "Ikut senang!",
  balanced: "Asisten keuanganmu",
  empathetic: "Turut prihatin, semangat ya",
  cautious: "Yuk sedikit rem pelan-pelan",
  confused: "Belum yakin maksudmu",
};

export const EMOTION_AVATAR_RING_COLOR: Record<BuddyAIEmotion, string> = {
  happy: "#34d399",
  balanced: "rgba(16, 185, 129, 0.7)",
  empathetic: "#38bdf8",
  cautious: "#fbbf24",
  confused: "#fb923c",
};

export const EMOTION_STATUS_TEXT_CLASS: Record<BuddyAIEmotion, string> = {
  happy: "text-emerald-600 dark:text-emerald-400",
  balanced: "text-muted-foreground",
  empathetic: "text-sky-600 dark:text-sky-400",
  cautious: "text-amber-600 dark:text-amber-400",
  confused: "text-orange-600 dark:text-orange-400",
};
