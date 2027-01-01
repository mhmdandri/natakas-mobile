import { useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import { Bell, CheckCheck, CheckCircle2, RefreshCw } from "lucide-react-native";
import { TopNavbar } from "@/components/layout/TopNavbar";
import { NotificationItemCard } from "@/components/notifications/NotificationItem";
import { CompactPagination } from "@/components/ui/CompactPagination";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { usePreferences } from "@/providers/PreferencesProvider";
import { useToast } from "@/providers/ToastProvider";
import {
  useDeleteNotification,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationsList,
  useUnreadNotificationCount,
} from "@/hooks/useNotificationsQuery";
import {
  useAcceptInvitation,
  useDeclineInvitation,
} from "@/hooks/useGroupsQuery";
import { formatUnreadBadge } from "@/lib/notificationHelpers";
import { getErrorMessage } from "@/lib/api";
import type { NotificationItem } from "@/types/notification";

export default function NotificationsScreen() {
  const { isDark } = usePreferences();
  const { toastError, toastSuccess } = useToast();

  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [page, setPage] = useState(1);

  const listQuery = useNotificationsList(filter, page, true);
  const unreadCountQuery = useUnreadNotificationCount(true);
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const deleteNotif = useDeleteNotification();
  const acceptInvite = useAcceptInvitation();
  const declineInvite = useDeclineInvitation();

  const items = listQuery.data?.data ?? [];
  const pagination = listQuery.data?.pagination;
  const unreadCount =
    listQuery.data?.unread_count ?? unreadCountQuery.data ?? 0;

  if (
    !listQuery.isFetching &&
    items.length === 0 &&
    page > 1 &&
    (pagination?.total_pages ?? 0) > 0
  ) {
    setPage(Math.min(page - 1, pagination?.total_pages ?? 1));
  }

  const isBusy =
    markRead.isPending ||
    deleteNotif.isPending ||
    acceptInvite.isPending ||
    declineInvite.isPending;

  const handleSelectItem = (item: NotificationItem) => {
    if (!item.is_read) {
      markRead.mutate(item.id);
    }
    if (item.type === "group_invitation") {
      if (item.metadata?.invitation_status === "accepted" && item.group_id) {
        router.push({ pathname: "/groups/[id]", params: { id: item.group_id } });
      } else if (item.metadata?.invitation_token) {
        router.push({
          pathname: "/(tabs)/groups",
          params: {
            accept_token: item.metadata.invitation_token,
            ...(item.group_id ? { group_id: item.group_id } : {}),
          },
        });
      } else {
        router.push("/(tabs)/groups");
      }
      return;
    }
    if (
      item.group_id &&
      item.type !== "group_member_removed" &&
      item.type !== "group_deleted"
    ) {
      router.push({ pathname: "/groups/[id]", params: { id: item.group_id } });
      return;
    }
    if (item.type.startsWith("group_") || item.type.startsWith("invitation_")) {
      router.push("/(tabs)/groups");
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0 || markAllRead.isPending) return;
    try {
      await markAllRead.mutateAsync();
      toastSuccess("Semua notifikasi ditandai sudah dibaca");
    } catch (e) {
      toastError(getErrorMessage(e, "Gagal menandai semua notifikasi."));
    }
  };

  const handleRespondInvitation = async (
    item: NotificationItem,
    action: "accept" | "decline",
  ) => {
    const token = item.metadata?.invitation_token;
    if (!token) return;
    try {
      if (action === "accept") {
        await acceptInvite.mutateAsync({
          token,
          group_id: item.group_id ?? undefined,
        });
        toastSuccess("Berhasil bergabung dengan grup");
        if (item.group_id) {
          router.push({
            pathname: "/groups/[id]",
            params: { id: item.group_id },
          });
        }
      } else {
        await declineInvite.mutateAsync(token);
        toastSuccess("Undangan ditolak");
      }
    } catch (e) {
      toastError(getErrorMessage(e, "Gagal memproses undangan."));
    }
  };

  const mutedColor = isDark ? "#a1a1aa" : "#71717a";

  return (
    <View className="flex-1 bg-background">
      <TopNavbar
        showBack
        title="Notifikasi"
        description="Lihat dan kelola notifikasi akunmu"
        rightAction={{
          id: "mark-all-read",
          label: "Tandai semua dibaca",
          icon: CheckCheck,
          onPress: () => void handleMarkAllRead(),
          disabled: unreadCount === 0 || markAllRead.isPending,
          variant: "outline",
        }}
      />

      <ScrollView
        contentContainerClassName="gap-4 p-4 pb-16"
        refreshControl={
          <RefreshControl
            refreshing={listQuery.isRefetching}
            onRefresh={() => void listQuery.refetch()}
            tintColor="#059669"
          />
        }
      >
        {/* Filter Tabs + Refresh Card */}
        <View className="flex-row items-center justify-between gap-2 rounded-xl border border-border bg-card p-3.5 shadow-sm">
          <View className="flex-row gap-1 rounded-lg bg-muted p-1">
            <Pressable
              onPress={() => {
                setFilter("all");
                setPage(1);
              }}
              className={`will-change-variable rounded-md px-3.5 py-1.5 ${
                filter === "all" ? "bg-card shadow-sm" : ""
              }`}
            >
              <Text
                className={`text-xs font-medium ${
                  filter === "all" ? "text-foreground" : "text-muted-foreground"
                }`}
              >
                Semua
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                setFilter("unread");
                setPage(1);
              }}
              className={`will-change-variable flex-row items-center gap-1.5 rounded-md px-3.5 py-1.5 ${
                filter === "unread" ? "bg-card shadow-sm" : ""
              }`}
            >
              <Text
                className={`text-xs font-medium ${
                  filter === "unread"
                    ? "text-foreground"
                    : "text-muted-foreground"
                }`}
              >
                Belum Dibaca
              </Text>
              {unreadCount > 0 && (
                <View className="min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 py-0.5">
                  <Text className="text-[10px] font-semibold leading-none text-white">
                    {formatUnreadBadge(unreadCount)}
                  </Text>
                </View>
              )}
            </Pressable>
          </View>

          <Button
            variant="outline"
            size="icon"
            disabled={listQuery.isFetching}
            onPress={() => void listQuery.refetch()}
            accessibilityLabel="Muat ulang notifikasi"
          >
            <RefreshCw size={15} color={isDark ? "#fafafa" : "#18181b"} />
          </Button>
        </View>

        {listQuery.isLoading ? (
          <View
            key="loading-notifications"
            className="overflow-hidden rounded-xl border border-border bg-card"
          >
            {[0, 1, 2, 3].map((idx) => (
              <View
                key={idx}
                className="flex-row items-start gap-3 border-b border-border px-4 py-3.5"
              >
                <Skeleton className="h-9 w-9 rounded-full" />
                <View className="flex-1 gap-2">
                  <Skeleton className="h-4 w-44" />
                  <Skeleton className="h-3.5 w-full" />
                  <Skeleton className="h-3.5 w-2/3" />
                </View>
              </View>
            ))}
          </View>
        ) : items.length === 0 ? (
          <View
            key="empty-notifications"
            className="items-center justify-center rounded-xl border border-dashed border-border bg-card px-6 py-16"
          >
            <View className="mb-3 h-12 w-12 items-center justify-center rounded-full bg-muted">
              {filter === "unread" ? (
                <CheckCircle2
                  size={24}
                  color={isDark ? "#34d399" : "#059669"}
                />
              ) : (
                <Bell size={24} color={mutedColor} />
              )}
            </View>
            <Text className="text-base font-semibold text-foreground">
              {filter === "unread"
                ? "Semua notifikasi sudah dibaca"
                : "Belum ada notifikasi"}
            </Text>
            <Text className="mt-1 text-center text-xs text-muted-foreground">
              {filter === "unread"
                ? "Tidak ada notifikasi yang belum dibaca saat ini."
                : "Undangan grup, anggota baru, serta aktivitas transaksi grup akan tampil di sini."}
            </Text>
            {filter === "unread" && (
              <Button
                variant="outline"
                size="sm"
                label="Lihat Semua Notifikasi"
                onPress={() => {
                  setFilter("all");
                  setPage(1);
                }}
                className="mt-4"
              />
            )}
          </View>
        ) : (
          <View
            key="list-notifications"
            className="overflow-hidden rounded-xl border border-border bg-card shadow-sm"
          >
            {items.map((item, idx) => (
              <View
                key={item.id}
                className={idx > 0 ? "border-t border-border" : undefined}
              >
                <NotificationItemCard
                  item={item}
                  isBusy={isBusy}
                  onSelect={handleSelectItem}
                  onMarkRead={(n) => {
                    markRead.mutate(n.id, {
                      onError: (e) =>
                        toastError(
                          getErrorMessage(e, "Gagal menandai notifikasi."),
                        ),
                    });
                  }}
                  onDelete={(n) => {
                    deleteNotif.mutate(n.id, {
                      onSuccess: () => toastSuccess("Notifikasi dihapus"),
                      onError: (e) =>
                        toastError(
                          getErrorMessage(e, "Gagal menghapus notifikasi."),
                        ),
                    });
                  }}
                  onRespondInvitation={handleRespondInvitation}
                />
              </View>
            ))}

            <CompactPagination
              pagination={pagination}
              itemLabel="notifikasi"
              isDisabled={listQuery.isFetching}
              onPageChange={setPage}
              className="px-4 py-3"
            />
          </View>
        )}
      </ScrollView>
    </View>
  );
}
