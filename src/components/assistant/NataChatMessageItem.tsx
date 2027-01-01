import { memo } from "react";
import { Image, Pressable, Text, View } from "react-native";
import { ArrowUpRight } from "lucide-react-native";
import { TransactionApprovalCard } from "@/components/assistant/TransactionApprovalCard";
import { TransferApprovalCard } from "@/components/assistant/TransferApprovalCard";
import { SuggestionChips } from "@/components/assistant/SuggestionChips";
import { navigateFromWebHref } from "@/lib/routeMapper";
import type { AssistantMessage } from "@/types/assistant";

type Props = {
  msg: AssistantMessage;
  isLatestMessage: boolean;
  isLoading: boolean;
  userFirstName?: string;
  onFinishStreaming: (messageId: string) => void;
  onSelectPrompt: (prompt: string) => void;
};

export const NataChatMessageItem = memo(function NataChatMessageItem({
  msg,
  isLatestMessage,
  isLoading,
  userFirstName,
  onFinishStreaming,
  onSelectPrompt,
}: Props) {
  const isUser = msg.role === "user";
  const msgActions =
    msg.actions && msg.actions.length > 0
      ? msg.actions
      : msg.action
        ? [msg.action]
        : [];
  const showCards = !isUser && !msg.isStreaming && msgActions.length > 0;
  const quickLinkCandidates =
    !isUser && !msg.isStreaming
      ? [...(msg.quickLink ? [msg.quickLink] : []), ...(msg.quickLinks ?? [])]
      : [];
  const visibleQuickLinks = quickLinkCandidates.filter(
    (link, idx, arr) =>
      arr.findIndex((other) => other.href === link.href) === idx,
  );
  const showFollowUp =
    !isUser &&
    isLatestMessage &&
    !msg.isStreaming &&
    !msg.isError &&
    !isLoading &&
    Boolean(msg.suggestedPrompts?.length);

  const displayText =
    msg.id.startsWith("nata-welcome") && userFirstName
      ? `Halo, ${userFirstName}! Nata siap bantu cek arus kas, cari catatan lama, atau buatkan draf transaksi baru. Mau mulai dari mana?`
      : msg.displayContent ??
        (msg.content.startsWith("[HASIL OCR STRUK]")
          ? "Mengirim foto struk untuk dicatat"
          : msg.content);

  return (
    <View className={`flex-row ${isUser ? "justify-end" : "justify-start"}`}>
      <View className="max-w-[90%]">
        <Pressable
          disabled={!msg.isStreaming}
          onPress={() => {
            if (msg.isStreaming) onFinishStreaming(msg.id);
          }}
          className={`rounded-2xl px-3.5 py-2.5 ${
            isUser
              ? "rounded-br-sm bg-emerald-600"
              : msg.isError
                ? "rounded-bl-sm border border-rose-500/30 bg-rose-500/10"
                : "rounded-bl-sm border border-border bg-card"
          }`}
        >
          {msg.localImageUrl ? (
            <Image
              source={{ uri: msg.localImageUrl }}
              className="mb-1.5 h-28 w-24 rounded-lg border border-white/15"
              resizeMode="cover"
            />
          ) : null}

          <Text
            className={`text-sm leading-relaxed ${
              isUser
                ? "text-white"
                : msg.isError
                  ? "text-rose-600 dark:text-rose-200"
                  : "text-foreground"
            }`}
          >
            {displayText}
            {msg.isStreaming ? " ▍" : ""}
          </Text>
        </Pressable>

        {visibleQuickLinks.length > 0 && (
          <View className="mt-2 flex-row flex-wrap gap-1.5">
            {visibleQuickLinks.map((link) => (
              <Pressable
                key={`${link.href}-${link.label}`}
                onPress={() => navigateFromWebHref(link.href)}
                className="flex-row items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 active:bg-emerald-500/20"
              >
                <Text className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  {link.label}
                </Text>
                <ArrowUpRight size={13} color="#10b981" />
              </Pressable>
            ))}
          </View>
        )}

        {showCards &&
          msgActions.map((act, idx) => {
            const cardStatus =
              msg.cardStatuses?.[idx] ?? msg.cardStatus ?? "pending";
            return act.type === "create_transfer" ? (
              <TransferApprovalCard
                key={`${msg.id}-card-${idx}`}
                messageId={msg.id}
                cardIndex={idx}
                draft={act}
                status={cardStatus}
              />
            ) : (
              <TransactionApprovalCard
                key={`${msg.id}-card-${idx}`}
                messageId={msg.id}
                cardIndex={idx}
                draft={act}
                status={cardStatus}
              />
            );
          })}

        {showFollowUp && (
          <SuggestionChips
            prompts={msg.suggestedPrompts ?? []}
            onSelect={onSelectPrompt}
            className="mt-2"
          />
        )}
      </View>
    </View>
  );
});
