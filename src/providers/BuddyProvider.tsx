import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "@/providers/AuthProvider";
import { useDashboardSummary } from "@/hooks/useDashboardQuery";
import {
  subscribeBuddyReaction,
  type BuddyBurstType,
  type BuddyReactionEvent,
} from "@/lib/buddyEvents";
import {
  BUDDY_MOOD_META,
  computeBuddyMood,
  DEFAULT_BUDDY_CONFIG,
  parseBuddyConfig,
  type BuddyConfig,
  type BuddyMoodId,
  type BuddyReactionId,
} from "@/types/buddy";

export type BuddyBurst = {
  id: number;
  type: BuddyBurstType;
  label: string;
};

type BuddyContextValue = {
  config: BuddyConfig;
  mood: BuddyMoodId;
  moodTag: string;
  moodMessage: string;
  reaction: BuddyReactionId;
  reactionTag: string | null;
  reactionMessage: string | null;
  burst: BuddyBurst | null;
  bubbleOpen: boolean;
  triggerReaction: (event: BuddyReactionEvent) => void;
  clearReaction: () => void;
  setBubbleOpen: (open: boolean) => void;
};

const BuddyContext = createContext<BuddyContextValue>({
  config: DEFAULT_BUDDY_CONFIG,
  mood: "idle",
  moodTag: BUDDY_MOOD_META.idle.tag,
  moodMessage: BUDDY_MOOD_META.idle.defaultMessage,
  reaction: null,
  reactionTag: null,
  reactionMessage: null,
  burst: null,
  bubbleOpen: false,
  triggerReaction: () => {},
  clearReaction: () => {},
  setBubbleOpen: () => {},
});

export function BuddyProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.data?.id;
  const rawBuddyConfig = user?.userProfile?.buddyConfig;

  const summaryQuery = useDashboardSummary(Boolean(userId), 6);
  const summary = summaryQuery.data;

  const config = useMemo(
    () => parseBuddyConfig(rawBuddyConfig),
    [rawBuddyConfig],
  );

  const moodSnapshot = useMemo(() => {
    const cm = summary?.current_month;
    const primarySummary =
      summary?.accounts_summary?.find((s) => s.currency === "IDR") ??
      summary?.accounts_summary?.[0];
    return computeBuddyMood({
      totalIncome: cm?.total_income ?? 0,
      totalExpense: cm?.total_expense ?? 0,
      transactionCount: cm?.transaction_count ?? 0,
      accountCount: summary?.accounts?.length ?? 0,
      totalBalance: primarySummary?.totalBalance ?? 0,
      topCategoryName: summary?.expense_by_category?.[0]?.name,
    });
  }, [summary]);

  const [reaction, setReaction] = useState<BuddyReactionId>(null);
  const [reactionTag, setReactionTag] = useState<string | null>(null);
  const [reactionMessage, setReactionMessage] = useState<string | null>(null);
  const [burst, setBurst] = useState<BuddyBurst | null>(null);
  const [bubbleOpen, setBubbleOpen] = useState(false);

  const delayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cleanupTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const burstSeqRef = useRef(0);

  const clearTimers = useCallback(() => {
    if (delayTimerRef.current) {
      clearTimeout(delayTimerRef.current);
      delayTimerRef.current = null;
    }
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    if (cleanupTimerRef.current) {
      clearTimeout(cleanupTimerRef.current);
      cleanupTimerRef.current = null;
    }
  }, []);

  const clearReaction = useCallback(() => {
    clearTimers();
    setBubbleOpen(false);
    cleanupTimerRef.current = setTimeout(() => {
      setReaction(null);
      setReactionTag(null);
      setReactionMessage(null);
      setBurst(null);
    }, 280);
  }, [clearTimers]);

  const triggerReaction = useCallback(
    (event: BuddyReactionEvent) => {
      clearTimers();

      const execute = () => {
        setReaction(event.type);
        setReactionTag(event.tag);
        setReactionMessage(event.message);
        if (event.burstType && event.burstLabel) {
          burstSeqRef.current += 1;
          setBurst({
            id: burstSeqRef.current,
            type: event.burstType,
            label: event.burstLabel,
          });
        } else {
          setBurst(null);
        }
        setBubbleOpen(true);

        hideTimerRef.current = setTimeout(() => {
          setBubbleOpen(false);
          cleanupTimerRef.current = setTimeout(() => {
            setReaction(null);
            setReactionTag(null);
            setReactionMessage(null);
            setBurst(null);
          }, 280);
        }, event.durationMs ?? 2800);
      };

      const delay = event.delayMs ?? 0;
      if (delay > 0) {
        delayTimerRef.current = setTimeout(execute, delay);
      } else {
        execute();
      }
    },
    [clearTimers],
  );

  useEffect(() => {
    const unsubscribe = subscribeBuddyReaction((event) => {
      triggerReaction(event);
    });
    return () => {
      unsubscribe();
      clearTimers();
    };
  }, [clearTimers, triggerReaction]);

  const value = useMemo<BuddyContextValue>(
    () => ({
      config,
      mood: moodSnapshot.mood,
      moodTag: moodSnapshot.tag,
      moodMessage: moodSnapshot.message,
      reaction,
      reactionTag,
      reactionMessage,
      burst,
      bubbleOpen,
      triggerReaction,
      clearReaction,
      setBubbleOpen,
    }),
    [
      bubbleOpen,
      burst,
      clearReaction,
      config,
      moodSnapshot.message,
      moodSnapshot.mood,
      moodSnapshot.tag,
      reaction,
      reactionMessage,
      reactionTag,
      triggerReaction,
    ],
  );

  return (
    <BuddyContext.Provider value={value}>{children}</BuddyContext.Provider>
  );
}

export function useBuddy() {
  return useContext(BuddyContext);
}
