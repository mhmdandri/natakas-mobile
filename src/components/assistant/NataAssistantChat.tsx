import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
} from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { RotateCcw, Send, Sparkles } from "lucide-react-native";
import { NataBuddyAvatar } from "@/components/buddy/NataBuddyAvatar";
import { NataChatMessageItem } from "@/components/assistant/NataChatMessageItem";
import { SuggestionChips } from "@/components/assistant/SuggestionChips";
import { useAuth } from "@/providers/AuthProvider";
import { useBuddy } from "@/providers/BuddyProvider";
import { usePreferences } from "@/providers/PreferencesProvider";
import {
  FALLBACK_STARTER_PROMPTS,
  useAssistant,
} from "@/providers/AssistantProvider";
import {
  EMOTION_AVATAR_RING_COLOR,
  EMOTION_STATUS_LABEL,
  EMOTION_STATUS_TEXT_CLASS,
  mapAssistantEmotionToAvatar,
} from "@/lib/assistantEmotion";

export function NataAssistantChat() {
  const { user } = useAuth();
  const { isDark } = usePreferences();
  const { config: buddyConfig, mood: buddyMood } = useBuddy();
  const {
    messages,
    isLoading,
    aiState,
    starterPrompts,
    sendMessage,
    finishStreaming,
    clearMessages,
    loadStarterPrompts,
  } = useAssistant();

  const [input, setInput] = useState("");
  const scrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const inputRef = useRef<ComponentRef<typeof TextInput> | null>(null);

  const userFirstName = (
    user?.userProfile?.firstName ||
    user?.data?.name ||
    ""
  )
    .trim()
    .split(/\s+/)[0];

  useEffect(() => {
    if (messages.length > 1) return;
    void loadStarterPrompts();
  }, [loadStarterPrompts, messages.length]);

  useEffect(() => {
    const timer = setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 60);
    return () => clearTimeout(timer);
  }, [messages.length, isLoading]);

  const handleSelectPrompt = useCallback(
    (prompt: string) => {
      if (isLoading) return;
      setInput(prompt);
      inputRef.current?.focus();
    },
    [isLoading],
  );

  const handleSend = useCallback(async () => {
    const note = input.trim();
    if (!note || isLoading) return;
    setInput("");
    await sendMessage(note);
  }, [input, isLoading, sendMessage]);

  const latestMessage = messages[messages.length - 1];
  const latestAssistantEmotion =
    latestMessage?.role === "assistant" && !latestMessage.isError
      ? latestMessage.emotion
      : undefined;
  const headerVisual = mapAssistantEmotionToAvatar(
    latestAssistantEmotion,
    buddyMood,
  );
  const isPreparingReply = aiState === "thinking" || aiState === "searching";
  const headerReaction =
    !isPreparingReply && latestMessage?.role === "assistant"
      ? latestMessage.isError
        ? "confused"
        : latestMessage.action && latestMessage.cardStatus === "pending"
          ? "income"
          : headerVisual.reaction
      : null;

  const avatarRingColor = latestAssistantEmotion
    ? EMOTION_AVATAR_RING_COLOR[latestAssistantEmotion]
    : "rgba(16, 185, 129, 0.7)";
  const statusTextClass = latestAssistantEmotion
    ? EMOTION_STATUS_TEXT_CLASS[latestAssistantEmotion]
    : "text-muted-foreground";

  const statusLabel =
    aiState === "thinking"
      ? `${buddyConfig.name} lagi berpikir...`
      : aiState === "typing"
        ? `${buddyConfig.name} lagi mengetik...`
        : latestAssistantEmotion
          ? EMOTION_STATUS_LABEL[latestAssistantEmotion]
          : "Siap bantu baca & catat keuangan";

  const mutedColor = isDark ? "#a1a1aa" : "#71717a";
  const canSend = input.trim().length > 0 && !isLoading;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
      className="flex-1 bg-background"
    >
      {/* Chat Header */}
      <View className="flex-row items-center justify-between gap-3 border-b border-border bg-card px-4 py-3">
        <View className="min-w-0 flex-1 flex-row items-center gap-3">
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              borderWidth: 2,
              borderColor: avatarRingColor,
            }}
            className="items-center justify-end overflow-hidden bg-background"
          >
            <NataBuddyAvatar
              config={buddyConfig}
              mood={isPreparingReply ? buddyMood : headerVisual.mood}
              aiState={aiState}
              reaction={headerReaction}
              idleMicro={!isPreparingReply ? headerVisual.idleMicro : null}
              size={40}
              tight
            />
          </View>
          <View className="min-w-0 flex-1">
            <View className="flex-row items-center gap-1.5">
              <Text
                numberOfLines={1}
                className="text-sm font-semibold text-foreground"
              >
                {buddyConfig.name} AI
              </Text>
              <Sparkles size={14} color="#10b981" />
            </View>
            <Text numberOfLines={1} className={`text-xs ${statusTextClass}`}>
              {statusLabel}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={clearMessages}
          accessibilityLabel="Mulai percakapan baru"
          className="h-8 w-8 items-center justify-center rounded-lg border border-border active:bg-muted"
        >
          <RotateCcw size={14} color={mutedColor} />
        </Pressable>
      </View>

      {/* Messages */}
      <ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="gap-4 px-4 py-4"
        onContentSizeChange={() => {
          scrollRef.current?.scrollToEnd({ animated: false });
        }}
      >
        {messages.map((msg, idx) => (
          <NataChatMessageItem
            key={msg.id}
            msg={msg}
            isLatestMessage={idx === messages.length - 1}
            isLoading={isLoading}
            userFirstName={userFirstName}
            onFinishStreaming={finishStreaming}
            onSelectPrompt={handleSelectPrompt}
          />
        ))}

        {isLoading && (
          <View className="flex-row justify-start">
            <View className="flex-row items-center gap-2 rounded-2xl rounded-bl-sm border border-border bg-card px-3.5 py-2.5">
              <Text className="text-xs text-muted-foreground">
                {buddyConfig.name} lagi berpikir
              </Text>
              <ActivityIndicator size="small" color="#10b981" />
            </View>
          </View>
        )}
      </ScrollView>

      {/* Starter suggestion chips */}
      {messages.length <= 1 && !isLoading && (
        <SuggestionChips
          prompts={starterPrompts ?? FALLBACK_STARTER_PROMPTS}
          onSelect={handleSelectPrompt}
          className="px-4 pb-2"
        />
      )}

      {/* Pill Composer */}
      <View className="border-t border-border bg-card px-3 pb-3 pt-2">
        <View className="flex-row items-end gap-1.5 rounded-[26px] border border-border bg-background p-1.5">
          <TextInput
            ref={inputRef}
            value={input}
            onChangeText={setInput}
            multiline
            maxLength={1500}
            editable={!isLoading}
            placeholder="Ask Nata AI"
            placeholderTextColor={mutedColor}
            className="max-h-28 min-h-10 flex-1 px-3 py-2 text-sm text-foreground"
            onSubmitEditing={() => {
              if (Platform.OS === "web") void handleSend();
            }}
          />

          <Pressable
            onPress={() => void handleSend()}
            disabled={!canSend}
            accessibilityLabel="Kirim pesan"
            className="h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-600 active:bg-emerald-700 disabled:opacity-45"
          >
            <Send size={16} color="#ffffff" />
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
