export type TransactionQueryFilters = {
  startDate?: string;
  endDate?: string;
  type?: string;
  scope?: string;
  q?: string;
  page?: number;
  limit?: number;
};

export const queryKeys = {
  auth: {
    me: ["auth", "me"] as const,
  },
  dashboard: {
    all: ["dashboard"] as const,
    summary: (months = 6) => ["dashboard", "summary", months] as const,
  },
  accounts: {
    all: ["accounts"] as const,
    byUser: (userId: string) => ["accounts", "user", userId] as const,
  },
  transactions: {
    all: ["transactions"] as const,
    byUser: (userId: string, filters?: TransactionQueryFilters) =>
      ["transactions", "user", userId, filters ?? {}] as const,
    byAccount: (accountId: string) =>
      ["transactions", "account", accountId] as const,
    byGroup: (groupId: string, filters?: TransactionQueryFilters) =>
      ["transactions", "group", groupId, filters ?? {}] as const,
  },
  categories: {
    all: ["categories"] as const,
    list: (groupId?: string | null) =>
      ["categories", groupId ?? "personal"] as const,
  },
  reports: {
    all: ["reports"] as const,
    financial: (
      preset?: string,
      startDate?: string,
      endDate?: string,
      months = 6,
    ) =>
      [
        "reports",
        "financial",
        {
          preset: preset ?? "",
          startDate: startDate ?? "",
          endDate: endDate ?? "",
          months,
        },
      ] as const,
  },
  groups: {
    all: ["groups"] as const,
    byUser: (userId: string) => ["groups", "user", userId] as const,
    detail: (groupId: string) => ["groups", "detail", groupId] as const,
  },
  invitations: {
    all: ["invitations"] as const,
    pending: ["invitations", "pending"] as const,
    byGroup: (groupId: string) => ["invitations", "group", groupId] as const,
    preview: (token: string, groupId?: string) =>
      ["invitations", "preview", token, groupId ?? ""] as const,
  },
  notifications: {
    all: ["notifications"] as const,
    unreadCount: ["notifications", "unread-count"] as const,
    list: (filter: "all" | "unread", page: number) =>
      ["notifications", "list", filter, page] as const,
  },
  profile: {
    me: ["profile", "me"] as const,
  },
  splitBills: {
    all: ["split-bills"] as const,
    list: (status: "all" | "open" | "settled") =>
      ["split-bills", "list", status] as const,
    summary: ["split-bills", "summary"] as const,
  },
  assistant: {
    suggestions: ["assistant", "suggestions"] as const,
  },
};
