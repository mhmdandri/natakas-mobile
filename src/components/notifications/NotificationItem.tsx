import { useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { Check, Trash2, X } from "lucide-react-native";
import { Badge } from "@/components/ui/Badge";
import {
  formatRelativeNotificationTime,
  getInvitationStatusBadge,
  getNotificationVisual,
  isActionableInvitationNotification,
} from "@/lib/notificationHelpers";
import { usePreferences } from "@/providers/PreferencesProvider";
import { cn } from "@/lib/utils";
import type { NotificationItem as NotificationRecord } from "@/types/notification";

type NotificationItemProps = {
  item: NotificationRecord;
  isBusy?: boolean;
  onSelect?: (item: NotificationRecord) => void;
  onMarkRead?: (item: NotificationRecord) => void;
  onDelete?: (item: NotificationRecord) => void;
  onRespondInvitation?: (
    item: NotificationRecord,
    action: "accept" | "decline",
  ) => Promise<void> | void;
};

export function NotificationItemCard({
  item,
  isBusy = false,
  onSelect,
  onMarkRead,
  onDelete,
  onRespondInvitation,
}: NotificationItemProps) {
  const { isDark } = usePreferences();
  const [activeAction, setActiveAction] = useState<"accept" | "decline" | null>(
    null,
  );

  const visual = getNotificationVisual(item, isDark);
  const Icon = visual.icon;
  const relativeTime = formatRelativeNotificationTime(item.created_at);
  const showInviteActions = isActionableInvitationNotification(item);
  const statusBadge =
    item.type === "group_invitation" && !showInviteActions
      ? getInvitationStatusBadge(item.metadata?.invitation_status)
      : null;

  const mutedColor = isDark ? "#a1a1aa" : "#71717a";

  const handleInvite = async (action: "accept" | "decline") => {
    if (isBusy || !onRespondInvitation) return;
    setActiveAction(action);
    try {
      await onRespondInvitation(item, action);
    } finally {
      setActiveAction(null);
    }
  };

  return (
    <Pressable
      disabled={isBusy}
      onPress={() => onSelect?.(item)}
      className={cn(
        "flex-row items-start gap-3 px-4 py-3.5",
        !item.is_read
          ? "bg-emerald-50/40 dark:bg-emerald-950/20"
          : "bg-card",
        isBusy && "opacity-70",
      )}
    >
      <View
        className={cn(
          "mt-0.5 h-9 w-9 shrink-0 items-center justify-center rounded-full",
          visual.iconBgClass,
        )}
      >
        <Icon size={16} color={visual.iconColor} />
      </View>

      <View className="min-w-0 flex-1 gap-1">
        <View className="flex-row items-start justify-between gap-2">
          <View className="min-w-0 flex-1 flex-row items-center gap-1.5">
            {!item.is_read && (
              <View className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
            )}
            <Text
              numberOfLines={1}
              className={cn(
                "flex-1 text-sm text-foreground",
                !item.is_read ? "font-semibold" : "font-medium",
              )}
            >
              {item.title}
            </Text>
          </View>
          {relativeTime ? (
            <Text className="shrink-0 text-[11px] text-muted-foreground">
              {relativeTime}
            </Text>
          ) : null}
        </View>

        <Text className="text-xs leading-5 text-muted-foreground">
          {item.message}
        </Text>

        {statusBadge && (
          <View className="self-start pt-1">
            <Badge
              variant="outline"
              className={statusBadge.bgClass}
              textClassName={statusBadge.textClass}
            >
              {statusBadge.label}
            </Badge>
          </View>
        )}

        {showInviteActions && onRespondInvitation && (
          <View className="flex-row items-center gap-2 pt-1.5">
            <Pressable
              disabled={isBusy}
              onPress={(e) => {
                e.stopPropagation();
                void handleInvite("accept");
              }}
              className="h-8 flex-row items-center gap-1 rounded-md bg-emerald-600 px-3 active:bg-emerald-700"
            >
              {activeAction === "accept" ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Check size={14} color="#ffffff" />
              )}
              <Text className="text-xs font-medium text-white">Terima</Text>
            </Pressable>

            <Pressable
              disabled={isBusy}
              onPress={(e) => {
                e.stopPropagation();
                void handleInvite("decline");
              }}
              className="h-8 flex-row items-center gap-1 rounded-md border border-border bg-card px-3 active:bg-muted"
            >
              {activeAction === "decline" ? (
                <ActivityIndicator size="small" color={mutedColor} />
              ) : (
                <X size={14} color={isDark ? "#fafafa" : "#18181b"} />
              )}
              <Text className="text-xs font-medium text-foreground">Tolak</Text>
            </Pressable>
          </View>
        )}

        {(onMarkRead || onDelete) && (
          <View className="flex-row items-center justify-end gap-2 pt-1">
            {!item.is_read && onMarkRead && (
              <Pressable
                disabled={isBusy}
                hitSlop={6}
                onPress={(e) => {
                  e.stopPropagation();
                  onMarkRead(item);
                }}
                className="flex-row items-center gap-1 rounded-md px-2 py-1 active:bg-muted"
              >
                <Check size={13} color={mutedColor} />
                <Text className="text-xs text-muted-foreground">
                  Tandai dibaca
                </Text>
              </Pressable>
            )}
            {onDelete && (
              <Pressable
                disabled={isBusy}
                hitSlop={6}
                onPress={(e) => {
                  e.stopPropagation();
                  onDelete(item);
                }}
                className="flex-row items-center gap-1 rounded-md px-2 py-1 active:bg-red-50 dark:active:bg-red-950/30"
              >
                <Trash2 size={13} color="#ef4444" />
                <Text className="text-xs text-muted-foreground">Hapus</Text>
              </Pressable>
            )}
          </View>
        )}
      </View>
    </Pressable>
  );
}
