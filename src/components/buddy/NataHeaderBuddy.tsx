import { useEffect, useRef, useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NataBuddyAvatar } from "@/components/buddy/NataBuddyAvatar";
import { useAuth } from "@/providers/AuthProvider";
import { useDashboardSummary } from "@/hooks/useDashboardQuery";
import { subscribeBuddyReaction } from "@/lib/buddyEvents";
import {
  BUDDY_MOOD_META,
  computeBuddyMood,
  parseBuddyConfig,
  pickRandomMessage,
  type BuddyMoodId,
  type BuddyReactionId,
} from "@/types/buddy";

const isNightHours = () => {
  const hour = new Date().getHours();
  return hour >= 22 || hour < 5;
};

export function NataHeaderBuddy() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const summaryQuery = useDashboardSummary(Boolean(user?.data?.id), 1);

  const config = parseBuddyConfig(user?.userProfile?.buddyConfig);
  const summary = summaryQuery.data;
  const cm = summary?.current_month;

  const primarySummary =
    summary?.accounts_summary?.find((s) => s.currency === "IDR") ??
    summary?.accounts_summary?.[0];
  const moodSnapshot = computeBuddyMood({
    totalIncome: cm?.total_income ?? 0,
    totalExpense: cm?.total_expense ?? 0,
    transactionCount: cm?.transaction_count ?? 0,
    accountCount: summary?.accounts?.length ?? 0,
    totalBalance: primarySummary?.totalBalance ?? 0,
    topCategoryName: summary?.expense_by_category?.[0]?.name,
  });

  const [nightSleep, setNightSleep] = useState(false);
  const awakeUntilRef = useRef(0);
  const [reaction, setReaction] = useState<BuddyReactionId>(null);
  const [reactionTag, setReactionTag] = useState<string | null>(null);
  const [reactionMessage, setReactionMessage] = useState<string | null>(null);
  const [bubbleOpen, setBubbleOpen] = useState(false);
  const pokeCountRef = useRef(0);
  const pokeResetRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rxTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rxCleanupRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const floatY = useSharedValue(0);
  const scale = useSharedValue(1);

  useEffect(() => {
    floatY.value = withRepeat(
      withSequence(
        withTiming(-2.5, { duration: 1700, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 1700, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      true,
    );
  }, [floatY]);

  useEffect(() => {
    const check = () =>
      setNightSleep(isNightHours() && Date.now() >= awakeUntilRef.current);
    check();
    const t = setInterval(check, 60000);
    return () => {
      clearInterval(t);
      if (pokeResetRef.current) clearTimeout(pokeResetRef.current);
      if (rxTimerRef.current) clearTimeout(rxTimerRef.current);
      if (rxCleanupRef.current) clearTimeout(rxCleanupRef.current);
    };
  }, []);

  // Listen for live income / expense / transfer reactions (delayed until toast finishes!)
  useEffect(() => {
    let delayTimer: ReturnType<typeof setTimeout> | null = null;
    const unsubscribe = subscribeBuddyReaction((event) => {
      if (delayTimer) clearTimeout(delayTimer);
      if (rxTimerRef.current) clearTimeout(rxTimerRef.current);
      if (rxCleanupRef.current) clearTimeout(rxCleanupRef.current);

      const trigger = () => {
        if (nightSleep) {
          awakeUntilRef.current = Date.now() + 60000;
          setNightSleep(false);
        }
        setReaction(event.type);
        setReactionTag(event.tag);
        setReactionMessage(event.message);
        setBubbleOpen(true);

        if (event.type === "income") {
          scale.value = withSequence(
            withTiming(0.9, { duration: 80 }),
            withTiming(1.16, { duration: 150 }),
            withTiming(0.96, { duration: 110 }),
            withTiming(1, { duration: 130 }),
          );
        } else {
          scale.value = withSequence(
            withTiming(0.93, { duration: 90 }),
            withTiming(1.07, { duration: 130 }),
            withTiming(1, { duration: 130 }),
          );
        }

        rxTimerRef.current = setTimeout(() => {
          // Close bubble FIRST so text never flashes during modal fade-out!
          setBubbleOpen(false);
          rxCleanupRef.current = setTimeout(() => {
            setReaction(null);
            setReactionTag(null);
            setReactionMessage(null);
          }, 300);
        }, event.durationMs ?? 3600);
      };

      const delay = event.delayMs ?? 3500;
      if (delay > 0) {
        delayTimer = setTimeout(trigger, delay);
      } else {
        trigger();
      }
    });

    return () => {
      if (delayTimer) clearTimeout(delayTimer);
      unsubscribe();
    };
  }, [nightSleep, scale]);

  const effectiveMood: BuddyMoodId = nightSleep ? "sleepy" : moodSnapshot.mood;
  const activeMeta =
    reaction === "tickle" || reaction === "income"
      ? BUDDY_MOOD_META.happy
      : reaction === "transfer" || reaction === "confused"
        ? BUDDY_MOOD_META.balanced
        : reaction === "annoyed"
          ? BUDDY_MOOD_META.worried
          : reaction === "angry" || reaction === "expense"
            ? BUDDY_MOOD_META.alert
            : BUDDY_MOOD_META[effectiveMood];

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: floatY.value }, { scale: scale.value }],
  }));

  const triggerBounce = () => {
    scale.set(
      withSequence(
        withTiming(0.92, { duration: 90 }),
        withTiming(1.08, { duration: 140 }),
        withTiming(1, { duration: 140 }),
      ),
    );
  };

  const handlePress = () => {
    triggerBounce();
    if (rxTimerRef.current) clearTimeout(rxTimerRef.current);
    if (rxCleanupRef.current) clearTimeout(rxCleanupRef.current);
    if (pokeResetRef.current) clearTimeout(pokeResetRef.current);

    if (nightSleep) {
      awakeUntilRef.current = Date.now() + 60000;
      setNightSleep(false);
      setReaction("tickle");
      setReactionTag("Baru Bangun");
      setReactionMessage(
        `Eh hai! ${config.name} bangun nih, ada yang mau dicatat malam ini?`,
      );
      setBubbleOpen(true);
    } else {
      pokeCountRef.current += 1;
      const count = pokeCountRef.current;
      if (count === 1) {
        setReaction(null);
        setReactionTag(null);
        setReactionMessage(pickRandomMessage(effectiveMood, moodSnapshot.message));
        setBubbleOpen(true);
      } else if (count <= 3) {
        setReaction("tickle");
        setReactionTag("Senang");
        setReactionMessage("Hehe, geli tau! Ada transaksi baru hari ini?");
        setBubbleOpen(true);
      } else if (count <= 5) {
        setReaction("confused");
        setReactionTag("Bingung");
        setReactionMessage(`Eh, kok dipencet terus? (${count}x)`);
        setBubbleOpen(true);
      } else {
        setReaction("angry");
        setReactionTag("Ngambek!");
        setReactionMessage(
          `Aduh, ${config.name} marah nih! (${count}x) Stop pencet dulu ya!`,
        );
        setBubbleOpen(true);
      }
    }

    rxTimerRef.current = setTimeout(() => {
      setBubbleOpen(false);
      rxCleanupRef.current = setTimeout(() => {
        setReaction(null);
        setReactionTag(null);
        setReactionMessage(null);
      }, 300);
    }, 3600);
    pokeResetRef.current = setTimeout(() => {
      pokeCountRef.current = 0;
    }, 3000);
  };

  const displayTag =
    reactionTag ??
    (nightSleep ? BUDDY_MOOD_META.sleepy.tag : moodSnapshot.tag);
  const displayMessage =
    reactionMessage ??
    (nightSleep ? BUDDY_MOOD_META.sleepy.defaultMessage : moodSnapshot.message);

  return (
    <>
      <Pressable
        onPress={handlePress}
        accessibilityLabel={`Sapa ${config.name}`}
        className="items-center"
      >
        <Animated.View style={animatedStyle} className="items-center">
          <View
            style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              padding: 2.5,
              backgroundColor: activeMeta.color,
            }}
          >
            <View className="flex-1 items-center justify-end overflow-hidden rounded-full bg-card">
              <NataBuddyAvatar
                config={config}
                mood={effectiveMood}
                reaction={reaction}
                size={43}
                tight
              />
            </View>
          </View>
          <View className="-mt-2 rounded-full border border-border bg-card px-2 py-[1px]">
            <Text
              numberOfLines={1}
              className="max-w-[70px] text-[9px] font-bold text-foreground"
            >
              {config.name || "Nata"}
            </Text>
          </View>
        </Animated.View>
      </Pressable>

      <Modal
        visible={bubbleOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setBubbleOpen(false)}
      >
        <Pressable
          className="flex-1 bg-transparent"
          onPress={() => setBubbleOpen(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={{ top: insets.top + 74, right: 16 }}
            className="absolute w-72 rounded-2xl border border-border bg-card px-4 py-3 shadow-2xl"
          >
            {/* Pointer arrow pointing up toward Nata in header */}
            <View
              style={{
                position: "absolute",
                top: -6,
                right: 98,
                width: 11,
                height: 11,
                transform: [{ rotate: "45deg" }],
              }}
              className="border-l border-t border-border bg-card"
            />
            <View className="items-center">
              <View
                className="mb-1 rounded-full px-2.5 py-0.5"
                style={{ backgroundColor: `${activeMeta.color}26` }}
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
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}
