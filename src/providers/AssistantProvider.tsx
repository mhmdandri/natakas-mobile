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
import { Platform } from "react-native";
import { File, Paths } from "expo-file-system";
import { api, getErrorMessage } from "@/lib/api";
import type {
  ApprovalCardStatus,
  AssistantChatApiResponse,
  AssistantMessage,
  AssistantSuggestionsResponse,
  BuddyAIEmotion,
  BuddyAIState,
  QuickLink,
} from "@/types/assistant";

export const FALLBACK_STARTER_PROMPTS = [
  "Cek saldo semua rekening saya",
  "Pengeluaran terbesar bulan ini apa?",
  "Bandingkan periode ini dengan sebelumnya",
  "Catat pengeluaran ",
];

const WELCOME_MESSAGE: AssistantMessage = {
  id: "nata-welcome",
  role: "assistant",
  content:
    "Halo! Nata siap bantu cek arus kas, cari catatan lama, atau buatkan draf transaksi baru. Mau mulai dari mana?",
  createdAt: Date.now(),
};

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizePrompts(raw: unknown, limit: number): string[] {
  if (!Array.isArray(raw)) return [];
  const result: string[] = [];
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const text = item.trimStart();
    if (!text.trim()) continue;
    if (result.includes(text)) continue;
    result.push(text);
    if (result.length >= limit) break;
  }
  return result;
}

function sanitizeForStorage(messages: AssistantMessage[]): AssistantMessage[] {
  return messages.slice(-40).map((m) => ({
    ...m,
    content: m.fullContent ?? m.content,
    fullContent: undefined,
    localImageUrl: undefined,
    isStreaming: false,
  }));
}

function readStoredMessages(file: File | null): AssistantMessage[] {
  if (!file) return [WELCOME_MESSAGE];
  try {
    if (file.exists) {
      const parsed = JSON.parse(file.textSync()) as unknown;
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed as AssistantMessage[];
      }
    }
  } catch {
    // ignore corrupt cache
  }
  return [WELCOME_MESSAGE];
}

function deriveLastEmotion(
  messages: AssistantMessage[],
): BuddyAIEmotion | null {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const m = messages[i];
    if (m.role === "assistant" && !m.isError && m.emotion) {
      return m.emotion;
    }
  }
  return null;
}

type AssistantContextValue = {
  messages: AssistantMessage[];
  isLoading: boolean;
  aiState: BuddyAIState;
  lastEmotion: BuddyAIEmotion | null;
  starterPrompts: string[] | null;
  isFabMenuOpen: boolean;
  setFabMenuOpen: (open: boolean) => void;
  sendMessage: (
    rawText: string,
    opts?: {
      localImageUrl?: string;
      displayContent?: string;
      skipTypewriter?: boolean;
    },
  ) => Promise<void>;
  finishStreaming: (messageId: string) => void;
  updateCardStatus: (
    messageId: string,
    status: ApprovalCardStatus,
    cardIndex?: number,
  ) => void;
  clearMessages: () => void;
  loadStarterPrompts: () => Promise<void>;
};

const AssistantContext = createContext<AssistantContextValue>({
  messages: [WELCOME_MESSAGE],
  isLoading: false,
  aiState: null,
  lastEmotion: null,
  starterPrompts: null,
  isFabMenuOpen: false,
  setFabMenuOpen: () => {},
  sendMessage: async () => {},
  finishStreaming: () => {},
  updateCardStatus: () => {},
  clearMessages: () => {},
  loadStarterPrompts: async () => {},
});

export function AssistantProvider({
  uid = "guest",
  children,
}: {
  uid?: string;
  children: ReactNode;
}) {
  const file = useMemo(() => {
    if (Platform.OS === "web" || uid === "guest") return null;
    try {
      return new File(Paths.document, `natakas-assistant-${uid}.json`);
    } catch {
      return null;
    }
  }, [uid]);

  const [messages, setMessages] = useState<AssistantMessage[]>(() =>
    readStoredMessages(file),
  );
  const [isLoading, setIsLoading] = useState(false);
  const [aiState, setAiState] = useState<BuddyAIState>(null);
  const [lastEmotion, setLastEmotion] = useState<BuddyAIEmotion | null>(() =>
    deriveLastEmotion(readStoredMessages(file)),
  );
  const [starterPrompts, setStarterPrompts] = useState<string[] | null>(null);
  const [isFabMenuOpen, setFabMenuOpen] = useState(false);

  const messagesRef = useRef(messages);
  const isLoadingRef = useRef(isLoading);
  const streamingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const starterReqRef = useRef<Promise<void> | null>(null);

  useEffect(() => {
    messagesRef.current = messages;
    if (!file) return;
    if (messages.some((m) => m.isStreaming)) return;
    try {
      file.write(JSON.stringify(sanitizeForStorage(messages)));
    } catch {
      // ignore persistence failure
    }
  }, [file, messages]);

  useEffect(() => {
    isLoadingRef.current = isLoading;
  }, [isLoading]);

  const stopStreamingTimer = useCallback(() => {
    if (streamingTimerRef.current) {
      clearInterval(streamingTimerRef.current);
      streamingTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopStreamingTimer();
    };
  }, [stopStreamingTimer]);

  const finishStreaming = useCallback(
    (messageId: string) => {
      stopStreamingTimer();
      setAiState((prev) => (isLoadingRef.current ? prev : null));
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId
            ? {
                ...m,
                content: m.fullContent ?? m.content,
                fullContent: undefined,
                isStreaming: false,
              }
            : m,
        ),
      );
    },
    [stopStreamingTimer],
  );

  const updateCardStatus = useCallback(
    (messageId: string, status: ApprovalCardStatus, cardIndex = 0) => {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId
            ? {
                ...m,
                cardStatus: cardIndex === 0 ? status : m.cardStatus,
                cardStatuses: {
                  ...(m.cardStatuses ?? {}),
                  [cardIndex]: status,
                },
              }
            : m,
        ),
      );
    },
    [],
  );

  const clearMessages = useCallback(() => {
    stopStreamingTimer();
    const fresh: AssistantMessage[] = [
      { ...WELCOME_MESSAGE, id: makeId("nata-welcome"), createdAt: Date.now() },
    ];
    setMessages(fresh);
    setIsLoading(false);
    setAiState(null);
    setLastEmotion(null);
  }, [stopStreamingTimer]);

  const loadStarterPrompts = useCallback(async () => {
    if (starterPrompts !== null || starterReqRef.current) return;
    starterReqRef.current = api<AssistantSuggestionsResponse>(
      "assistant/suggestions",
    )
      .then((res) => {
        const prompts = normalizePrompts(res?.data?.prompts, 4);
        setStarterPrompts(
          prompts.length > 0 ? prompts : FALLBACK_STARTER_PROMPTS,
        );
      })
      .catch(() => {
        setStarterPrompts(FALLBACK_STARTER_PROMPTS);
      })
      .finally(() => {
        starterReqRef.current = null;
      });
    await starterReqRef.current;
  }, [starterPrompts]);

  const sendMessage = useCallback(
    async (
      rawText: string,
      opts?: {
        localImageUrl?: string;
        displayContent?: string;
        skipTypewriter?: boolean;
      },
    ) => {
      const text = rawText.trim();
      if (!text || isLoadingRef.current) return;

      const currentMsgs = messagesRef.current;
      const streamingMsg = currentMsgs.find((m) => m.isStreaming);
      if (streamingMsg) {
        finishStreaming(streamingMsg.id);
      }

      const historyPayload = currentMsgs
        .filter((m) => !m.id.startsWith("nata-welcome") && !m.isError)
        .slice(-8)
        .map((m) => {
          let content = m.fullContent ?? m.content;
          if (m.action) {
            content += `\n[Draft transaksi ${m.action.title} Rp${m.action.amount} sudah ditampilkan ke user]`;
          }
          return { role: m.role, content };
        });

      const userMsg: AssistantMessage = {
        id: makeId("user"),
        role: "user",
        content: text,
        displayContent: opts?.displayContent,
        localImageUrl: opts?.localImageUrl,
        createdAt: Date.now(),
      };

      setMessages((prev) => [...prev, userMsg]);
      setIsLoading(true);
      setAiState("thinking");

      try {
        const response = await api<AssistantChatApiResponse>(
          "assistant/chat",
          "POST",
          {
            message: text,
            history: historyPayload,
            voice_mode: false,
          },
          true,
          60000,
        );

        const fullReply =
          response?.data?.reply?.trim() ||
          "Maaf, Nata belum bisa menjawab sekarang. Boleh coba lagi sebentar lagi ya.";
        const emotion = response?.data?.emotion ?? "balanced";
        const rawActions = response?.data?.actions;
        const action = response?.data?.action ?? null;
        const actions =
          rawActions && rawActions.length > 0
            ? rawActions
            : action
              ? [action]
              : [];
        const quickLink = response?.data?.quick_link ?? null;
        const rawQuickLinks = response?.data?.quick_links;
        const quickLinks: QuickLink[] = Array.isArray(rawQuickLinks)
          ? rawQuickLinks.filter(
              (link): link is QuickLink =>
                Boolean(link) &&
                typeof link.label === "string" &&
                typeof link.href === "string" &&
                link.label.trim().length > 0 &&
                link.href.startsWith("/"),
            )
          : [];
        const suggestedPrompts = normalizePrompts(
          response?.data?.suggested_prompts,
          3,
        );
        const cardStatuses: Record<number, ApprovalCardStatus> = {};
        actions.forEach((_, idx) => {
          cardStatuses[idx] = "pending";
        });
        const assistantId = makeId("assistant");
        const skipTypewriter = opts?.skipTypewriter === true;

        const assistantMsg: AssistantMessage = {
          id: assistantId,
          role: "assistant",
          content: skipTypewriter ? fullReply : "",
          fullContent: skipTypewriter ? undefined : fullReply,
          emotion,
          isStreaming: !skipTypewriter,
          action: actions[0] ?? null,
          actions,
          cardStatus: actions.length > 0 ? "pending" : undefined,
          cardStatuses: actions.length > 0 ? cardStatuses : undefined,
          quickLink,
          quickLinks: quickLinks.length > 0 ? quickLinks : undefined,
          suggestedPrompts:
            suggestedPrompts.length > 0 ? suggestedPrompts : undefined,
          createdAt: Date.now(),
        };

        setMessages((prev) => [...prev, assistantMsg]);
        setIsLoading(false);
        setAiState(skipTypewriter ? null : "typing");
        setLastEmotion(emotion);

        if (skipTypewriter) return;

        const chars = Array.from(fullReply);
        const step = Math.max(2, Math.ceil(chars.length / 45));
        let index = 0;

        stopStreamingTimer();
        streamingTimerRef.current = setInterval(() => {
          index = Math.min(chars.length, index + step);
          const partial = chars.slice(0, index).join("");
          const done = index >= chars.length;

          setAiState(done ? null : "typing");
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    content: partial,
                    isStreaming: !done,
                    fullContent: done ? undefined : fullReply,
                  }
                : m,
            ),
          );

          if (done) {
            stopStreamingTimer();
          }
        }, 22);
      } catch (err) {
        const errMsg = getErrorMessage(
          err,
          "Nata sedang istirahat sebentar. Coba kirim lagi ya.",
        );
        setIsLoading(false);
        setAiState(null);
        setLastEmotion("confused");
        setMessages((prev) => [
          ...prev,
          {
            id: makeId("assistant-err"),
            role: "assistant",
            content: errMsg,
            isError: true,
            createdAt: Date.now(),
          },
        ]);
      }
    },
    [finishStreaming, stopStreamingTimer],
  );

  const value = useMemo<AssistantContextValue>(
    () => ({
      messages,
      isLoading,
      aiState,
      lastEmotion,
      starterPrompts,
      isFabMenuOpen,
      setFabMenuOpen,
      sendMessage,
      finishStreaming,
      updateCardStatus,
      clearMessages,
      loadStarterPrompts,
    }),
    [
      aiState,
      clearMessages,
      finishStreaming,
      isFabMenuOpen,
      isLoading,
      lastEmotion,
      loadStarterPrompts,
      messages,
      sendMessage,
      starterPrompts,
      updateCardStatus,
    ],
  );

  return (
    <AssistantContext.Provider value={value}>
      {children}
    </AssistantContext.Provider>
  );
}

export function useAssistant() {
  return useContext(AssistantContext);
}
