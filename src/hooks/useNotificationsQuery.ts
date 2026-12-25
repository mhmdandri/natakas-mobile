import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { api } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";
import type {
  NotificationListResponse,
  NotificationMarkAllReadResponse,
  NotificationMarkReadResponse,
  NotificationUnreadCountResponse,
} from "@/types/notification";

const PAGE_LIMIT = 15;

export function useUnreadNotificationCount(enabled = true) {
  return useQuery({
    queryKey: queryKeys.notifications.unreadCount,
    queryFn: async () => {
      const res = await api<NotificationUnreadCountResponse>(
        "notifications/unread-count",
      );
      return res.unread_count ?? 0;
    },
    enabled,
    refetchInterval: 30_000,
  });
}

export function useNotificationsList(
  filter: "all" | "unread",
  page: number,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.notifications.list(filter, page),
    queryFn: () => {
      const unreadQuery = filter === "unread" ? "&unread_only=true" : "";
      return api<NotificationListResponse>(
        `notifications?page=${page}&limit=${PAGE_LIMIT}${unreadQuery}`,
      );
    },
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useMarkNotificationRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      api<NotificationMarkReadResponse>(`notifications/${id}/read`, "PUT"),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.notifications.all });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api<NotificationMarkAllReadResponse>("notifications/read-all", "PUT"),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.notifications.all });
    },
  });
}

export function useDeleteNotification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api(`notifications/${id}`, "DELETE"),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.notifications.all });
    },
  });
}
