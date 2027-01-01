import { useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { Sparkles } from "lucide-react-native";
import { NataBuddyAvatar } from "@/components/buddy/NataBuddyAvatar";
import { useBuddy } from "@/providers/BuddyProvider";
import { useAssistant } from "@/providers/AssistantProvider";
import { mapAssistantEmotionToAvatar } from "@/lib/assistantEmotion";
import {
  BUDDY_MOOD_META,
  BUDDY_MOOD_MICRO_POOLS,
  pickRandomMessage,
  type BuddyIdleMicroId,
  type BuddyMoodId,
} from "@/types/buddy";
import { cn } from "@/lib/utils";

const isNightHours = () => {
  const hour = new Date().getHours();
  return hour >= 22 || hour < 5;
};

type NataBottomTabBuddyProps = {
  isActive: boolean;
  suppressAutoBubble?: boolean;
  onPressNavigate: () => void;
};

export function NataBottomTabBuddy({
  isActive,
  suppressAutoBubble = false,
  onPressNavigate,
}: NataBottomTabBuddyProps) {
  const {
    config,
    mood,
    moodTag,
    moodMessage,
    reaction,
    reactionTag,
    reactionMessage,
    burst,
    bubbleOpen,
    triggerReaction,
  } = useBuddy();

  const { aiState, lastEmotion, isFabMenuOpen } = useAssistant();

  const [idleMicro, setIdleMicro] = useState<BuddyIdleMicroId>(null);
  const [autoMessage, setAutoMessage] = useState<string | null>(null);
  const [autoBubbleOpen, setAutoBubbleOpen] = useState(false);
  const [askBubbleVisible, setAskBubbleVisible] = useState(true);
  const [nightSleep, setNightSleep] = useState(() => isNightHours());

  const lastMicroRef = useRef<BuddyIdleMicroId>(null);
  const autoBubbleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const awakeUntilRef = useRef(0);
  const pokeCountRef = useRef(0);
  const pokeResetRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reactionRef = useRef(reaction);
  const bubbleOpenRef = useRef(bubbleOpen);
  const moodRef = useRef(mood);
  const moodMessageRef = useRef(moodMessage);

  useEffect(() => {
    reactionRef.current = reaction;
    bubbleOpenRef.current = bubbleOpen;
    moodRef.current = mood;
    moodMessageRef.current = moodMessage;
  }, [bubbleOpen, mood, moodMessage, reaction]);

  const floatY = useSharedValue(0);
  const scale = useSharedValue(1);

  useEffect(() => {
    floatY.value = withRepeat(
      withSequence(
        withTiming(-2, { duration: 1700, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 1700, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      true,
    );
  }, [floatY]);

  useEffect(() => {
    const timer = setInterval(() => {
      setNightSleep(isNightHours() && Date.now() >= awakeUntilRef.current);
    }, 60000);
    return () => {
      clearInterval(timer);
      if (pokeResetRef.current) clearTimeout(pokeResetRef.current);
      if (autoBubbleTimerRef.current) clearTimeout(autoBubbleTimerRef.current);
    };
  }, []);

  // Hide initial "Ask Nata AI" bubble after 5 seconds
  useEffect(() => {
    if (!askBubbleVisible) return;
    const timer = setTimeout(() => setAskBubbleVisible(false), 5000);
    return () => clearTimeout(timer);
  }, [askBubbleVisible]);

  // Periodic floating mood message bubble (every 35s for 4.5s)
  useEffect(() => {
    const rotate = setInterval(() => {
      if (reactionRef.current || bubbleOpenRef.current) return;
      const currentMood: BuddyMoodId =
        isNightHours() && Date.now() >= awakeUntilRef.current
          ? "sleepy"
          : moodRef.current;
      setAutoMessage((prev) =>
        pickRandomMessage(currentMood, prev ?? moodMessageRef.current),
      );
      setAutoBubbleOpen(true);
      if (autoBubbleTimerRef.current) clearTimeout(autoBubbleTimerRef.current);
      autoBubbleTimerRef.current = setTimeout(() => {
        setAutoBubbleOpen(false);
      }, 4500);
    }, 35000);
    return () => {
      clearInterval(rotate);
      if (autoBubbleTimerRef.current) clearTimeout(autoBubbleTimerRef.current);
    };
  }, []);

  // Idle micro-animations
  useEffect(() => {
    let resetTimer: ReturnType<typeof setTimeout> | null = null;
    const runMicro = () => {
      if (reactionRef.current) return;
      const currentMood: BuddyMoodId =
        isNightHours() && Date.now() >= awakeUntilRef.current
          ? "sleepy"
          : moodRef.current;
      const pool =
        BUDDY_MOOD_MICRO_POOLS[currentMood] ?? BUDDY_MOOD_MICRO_POOLS.idle;
      if (!pool.length) return;
      const choices = pool.filter((m) => m !== lastMicroRef.current);
      const picked =
        choices[Math.floor(Math.random() * choices.length)] ?? pool[0];
      lastMicroRef.current = picked;
      setIdleMicro(picked);

      const duration = picked === "blink" || picked === "wink" ? 1050 : 1750;
      if (resetTimer) clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        setIdleMicro((cur) => (cur === picked ? null : cur));
      }, duration);
    };

    const first = setTimeout(runMicro, 2000);
    const interval = setInterval(runMicro, 5000);
    return () => {
      clearTimeout(first);
      clearInterval(interval);
      if (resetTimer) clearTimeout(resetTimer);
    };
  }, []);

  const effectiveMood: BuddyMoodId = nightSleep ? "sleepy" : mood;
  const aiVisual = mapAssistantEmotionToAvatar(lastEmotion, effectiveMood);
  const avatarMood = reaction ? effectiveMood : aiVisual.mood;
  const avatarReaction = reaction ?? aiVisual.reaction;
  const avatarIdleMicro = reaction ? null : (idleMicro ?? aiVisual.idleMicro);

  const activeMeta =
    reaction === "income" || reaction === "tickle"
      ? BUDDY_MOOD_META.happy
      : reaction === "transfer" || reaction === "confused"
        ? BUDDY_MOOD_META.balanced
        : reaction === "expense" || reaction === "angry"
          ? BUDDY_MOOD_META.alert
          : reaction === "annoyed"
            ? BUDDY_MOOD_META.worried
            : BUDDY_MOOD_META[effectiveMood];

  const displayTag =
    reactionTag ?? (nightSleep ? BUDDY_MOOD_META.sleepy.tag : moodTag);
  const displayMessage =
    reactionMessage ??
    autoMessage ??
    (nightSleep ? BUDDY_MOOD_META.sleepy.defaultMessage : moodMessage);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: floatY.value }, { scale: scale.value }],
  }));

  const triggerBounce = () => {
    scale.set(
      withSequence(
        withTiming(0.92, { duration: 85 }),
        withTiming(1.09, { duration: 130 }),
        withTiming(1, { duration: 130 }),
      ),
    );
  };

  const handlePoke = () => {
    triggerBounce();
    if (pokeResetRef.current) clearTimeout(pokeResetRef.current);
    setAskBubbleVisible(false);
    setAutoBubbleOpen(false);

    const buddyName = config.name || "Nata";

    if (nightSleep) {
      awakeUntilRef.current = Date.now() + 60000;
      setNightSleep(false);
      triggerReaction({
        type: "tickle",
        tag: "Baru Bangun",
        message: `Eh hai! ${buddyName} bangun nih, ada yang mau dicatat malam ini?`,
        burstType: "transfer",
        burstLabel: "Hai!",
        durationMs: 2600,
      });
      return;
    }

    pokeCountRef.current += 1;
    const count = pokeCountRef.current;

    if (count <= 2) {
      triggerReaction({
        type: "tickle",
        tag: "Senang",
        message: "Hehe, geli tau! Ada transaksi baru hari ini?",
        burstType: "income",
        burstLabel: "Hehe!",
        durationMs: 2200,
      });
    } else if (count <= 4) {
      triggerReaction({
        type: "confused",
        tag: "Bingung",
        message: `Eh, kok dipencet terus? (${count}x)`,
        burstType: "income",
        burstLabel: "??",
        durationMs: 2400,
      });
    } else if (count <= 6) {
      triggerReaction({
        type: "annoyed",
        tag: "Terganggu",
        message: `Hei, jangan diganggu terus dong — ${buddyName} lagi hitung kas nih!`,
        burstType: "expense",
        burstLabel: "Hmm!",
        durationMs: 2500,
      });
    } else {
      triggerReaction({
        type: "angry",
        tag: "Ngambek!",
        message: `Aduh, ${buddyName} marah nih! (${count}x) Stop klik dulu ya!`,
        burstType: "expense",
        burstLabel: "Grr!",
        durationMs: 2800,
      });
    }

    pokeResetRef.current = setTimeout(() => {
      pokeCountRef.current = 0;
    }, 2900);
  };

  const canShowPassiveBubble =
    !isActive && !suppressAutoBubble && !isFabMenuOpen;
  const showFullSpeechBubble =
    bubbleOpen || (autoBubbleOpen && canShowPassiveBubble);
  const showAskBubble =
    !showFullSpeechBubble && askBubbleVisible && canShowPassiveBubble;

  return (
    <View className="relative flex-1 items-center justify-end overflow-visible">
      {/* Floating Full Speech Bubble */}
      {showFullSpeechBubble && (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            bottom: 66,
            width: 240,
            zIndex: 60,
          }}
          className="items-center rounded-2xl border border-border bg-card px-3.5 py-2.5 shadow-xl"
        >
          <View
            className="mb-1 rounded-full px-2 py-0.5"
            style={{ backgroundColor: `${activeMeta.color}28` }}
          >
            <Text
              className="text-[10px] font-bold uppercase tracking-wider"
              style={{ color: activeMeta.color }}
            >
              {displayTag}
            </Text>
          </View>
          <Text className="text-center text-xs leading-relaxed text-foreground">
            {displayMessage}
          </Text>
          <View
            style={{
              position: "absolute",
              bottom: -6,
              width: 11,
              height: 11,
              transform: [{ rotate: "45deg" }],
            }}
            className="border-b border-r border-border bg-card"
          />
        </View>
      )}

      {/* Initial Compact "Ask Nata AI" Bubble */}
      {showAskBubble && (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            bottom: 66,
            zIndex: 60,
          }}
          className="flex-row items-center gap-1.5 rounded-2xl border border-emerald-500/40 bg-card px-3 py-1.5 shadow-lg"
        >
          <Sparkles size={13} color="#10b981" />
          <Text className="text-xs font-medium text-foreground">
            Ask Nata AI
          </Text>
          <View
            style={{
              position: "absolute",
              bottom: -5,
              left: "50%",
              marginLeft: -5,
              width: 10,
              height: 10,
              transform: [{ rotate: "45deg" }],
            }}
            className="border-b border-r border-emerald-500/40 bg-card"
          />
        </View>
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityState={isActive ? { selected: true } : {}}
        accessibilityLabel={
          config.name ? `Buka ${config.name} AI` : "Buka Nata AI"
        }
        onLongPress={handlePoke}
        delayLongPress={450}
        onPress={() => {
          setAskBubbleVisible(false);
          setAutoBubbleOpen(false);
          if (isActive) {
            handlePoke();
            return;
          }
          if (nightSleep) {
            handlePoke();
          }
          onPressNavigate();
        }}
        className="items-center justify-center gap-0.5 pb-0.5 pt-0.5 active:scale-95"
      >
        <Animated.View style={animatedStyle} className="relative -mt-5">
          <View
            style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              padding: 2.5,
              backgroundColor: activeMeta.color,
              shadowColor: activeMeta.color,
              shadowOffset: { width: 0, height: 3 },
              shadowOpacity: 0.35,
              shadowRadius: 8,
              elevation: 6,
            }}
            className={cn(isActive && "border-2 border-emerald-500/40")}
          >
            <View className="flex-1 items-center justify-end overflow-hidden rounded-full bg-card">
              <NataBuddyAvatar
                config={config}
                mood={avatarMood}
                aiState={aiState}
                reaction={avatarReaction}
                idleMicro={avatarIdleMicro}
                size={43}
                tight
              />
            </View>
          </View>

          {burst && (
            <View
              pointerEvents="none"
              className="absolute -top-2.5 left-0 right-0 items-center"
            >
              <View
                className={cn(
                  "rounded-full px-1.5 py-0.5 shadow",
                  burst.type === "income"
                    ? "bg-emerald-500"
                    : burst.type === "transfer"
                      ? "bg-sky-500"
                      : "bg-red-400",
                )}
              >
                <Text className="text-[9px] font-extrabold text-white">
                  {burst.label}
                </Text>
              </View>
            </View>
          )}
        </Animated.View>

        <Text
          numberOfLines={1}
          className={cn(
            "max-w-[68px] text-[11px] leading-none",
            isActive
              ? "font-medium text-emerald-600 dark:text-emerald-400"
              : "text-gray-600 dark:text-zinc-300",
          )}
        >
          {config.name || "Nata AI"}
        </Text>
      </Pressable>
    </View>
  );
}
