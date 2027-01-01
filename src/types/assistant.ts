export type TransactionDraftAction = {
  type: "create_transaction";
  tx_type: "income" | "expense";
  scope?: "personal" | "group";
  group_id?: string | null;
  group_name?: string;
  title: string;
  amount: number;
  category_id: string | null;
  account_id: string | null;
  description: string;
  date: string;
};

export type TransferDraftAction = {
  type: "create_transfer";
  title: string;
  amount: number;
  from_account_id: string | null;
  to_account_id: string | null;
  description: string;
  date: string;
};

export type AssistantAction = TransactionDraftAction | TransferDraftAction;

export type ApprovalCardStatus = "pending" | "saved" | "cancelled";

export type BuddyAIEmotion =
  | "happy"
  | "balanced"
  | "empathetic"
  | "cautious"
  | "confused";

export type QuickLink = {
  label: string;
  href: string;
};

export type AssistantMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  localImageUrl?: string;
  displayContent?: string;
  emotion?: BuddyAIEmotion;
  fullContent?: string;
  isStreaming?: boolean;
  action?: AssistantAction | null;
  actions?: AssistantAction[];
  cardStatus?: ApprovalCardStatus;
  cardStatuses?: Record<number, ApprovalCardStatus>;
  quickLink?: QuickLink | null;
  quickLinks?: QuickLink[];
  suggestedPrompts?: string[];
  createdAt: number;
  isError?: boolean;
};

export type AssistantChatApiResponse = {
  data: {
    reply: string;
    emotion?: BuddyAIEmotion;
    action?: AssistantAction | null;
    actions?: AssistantAction[];
    quick_link?: QuickLink | null;
    quick_links?: QuickLink[];
    used_tools?: string[];
    suggested_prompts?: string[];
  };
};

export type AssistantSuggestionsResponse = {
  data: {
    prompts: string[];
  };
};

export type BuddyAIState = "thinking" | "searching" | "typing" | null;
