import { useState, type ReactNode } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowLeft,
  Bell,
  LogOut,
  Pencil,
  User2,
  type LucideIcon,
} from "lucide-react-native";
import { useAuth } from "@/providers/AuthProvider";
import { usePreferences } from "@/providers/PreferencesProvider";
import { useUnreadNotificationCount } from "@/hooks/useNotificationsQuery";
import { formatUnreadBadge } from "@/lib/notificationHelpers";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils";

export type NavbarAction = {
  id: string;
  label: string;
  icon: LucideIcon;
  onPress: () => void;
  disabled?: boolean;
  variant?: "outline" | "primary" | "danger";
};

type TopNavbarProps = {
  title: string;
  description?: string;
  subtitleNode?: ReactNode;
  centerNode?: ReactNode;
  showBack?: boolean;
  onBack?: () => void;
  rightAction?: NavbarAction;
  isLoadingTitle?: boolean;
};

export function TopNavbar({
  title,
  description,
  subtitleNode,
  centerNode,
  showBack = false,
  onBack,
  rightAction,
  isLoadingTitle = false,
}: TopNavbarProps) {
  const insets = useSafeAreaInsets();
  const { user, isLoading, isLoggingOut, logout } = useAuth();
  const { isDark } = usePreferences();
  const [menuOpen, setMenuOpen] = useState(false);

  const unreadQuery = useUnreadNotificationCount(Boolean(user?.data?.id));
  const unreadCount = unreadQuery.data ?? 0;

  const firstName = user?.userProfile?.firstName || user?.data?.name || "?";
  const displayName = user?.userProfile?.lastName
    ? `${firstName} ${user.userProfile.lastName}`
    : firstName;
  const initial = (displayName.charAt(0) || "?").toUpperCase();

  const iconColor = isDark ? "#e4e4e7" : "#3f3f46";
  const ActionIcon = rightAction?.icon;

  return (
    <>
      <View
        style={{ paddingTop: insets.top + 10 }}
        className="border-b border-border bg-card px-4 pb-3"
      >
        <View className="flex-row items-center justify-between gap-2">
          <View className="min-w-0 flex-1 flex-row items-center gap-2.5">
            {showBack && (
              <Pressable
                hitSlop={10}
                onPress={onBack ?? (() => router.back())}
                accessibilityLabel="Kembali"
                className="h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-card active:bg-muted"
              >
                <ArrowLeft size={18} color={iconColor} />
              </Pressable>
            )}
            <View className="min-w-0 flex-1">
              {isLoadingTitle ? (
                <Skeleton className="h-6 w-40" />
              ) : (
                <Text
                  numberOfLines={1}
                  className="text-lg font-semibold text-foreground"
                >
                  {title}
                </Text>
              )}
              {isLoading || !user || isLoadingTitle ? (
                <Skeleton className="mt-1.5 h-3.5 w-36" />
              ) : subtitleNode ? (
                <View className="mt-1">{subtitleNode}</View>
              ) : description ? (
                <Text
                  numberOfLines={1}
                  className="mt-0.5 text-xs text-muted-foreground"
                >
                  {description}
                </Text>
              ) : null}
            </View>
          </View>

          {centerNode && !isLoading && user ? (
            <View className="shrink-0 items-center justify-center px-1">
              {centerNode}
            </View>
          ) : null}

          <View className="shrink-0 flex-row items-center gap-1.5">
            {rightAction && ActionIcon && (
              <Pressable
                disabled={rightAction.disabled}
                onPress={rightAction.onPress}
                accessibilityLabel={rightAction.label}
                className={cn(
                  "h-9 w-9 items-center justify-center rounded-full border active:opacity-75",
                  rightAction.variant === "primary"
                    ? "border-transparent bg-emerald-600"
                    : rightAction.variant === "danger"
                      ? "border-transparent bg-red-600"
                      : "border-gray-300 bg-white dark:border-zinc-700 dark:bg-transparent",
                  rightAction.disabled && "opacity-40",
                )}
              >
                <ActionIcon
                  size={16}
                  color={
                    rightAction.variant === "primary" ||
                    rightAction.variant === "danger"
                      ? "#ffffff"
                      : iconColor
                  }
                />
              </Pressable>
            )}

            {/* Notification Bell */}
            <Pressable
              onPress={() => router.push("/notifications")}
              accessibilityLabel="Notifikasi"
              className="relative h-9 w-9 items-center justify-center rounded-full border border-border bg-card active:bg-muted"
            >
              <Bell size={17} color={iconColor} />
              {unreadCount > 0 && (
                <View className="absolute -right-0.5 -top-0.5 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 py-0.5">
                  <Text className="text-[9px] font-bold leading-none text-white">
                    {formatUnreadBadge(unreadCount)}
                  </Text>
                </View>
              )}
            </Pressable>

            {/* Profile Avatar Trigger */}
            {isLoading || !user ? (
              <Skeleton className="h-9 w-9 rounded-full" />
            ) : (
              <Pressable
                onPress={() => setMenuOpen(true)}
                disabled={isLoggingOut}
                accessibilityLabel="Menu akun"
                className="h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-border bg-card active:opacity-80"
              >
                <UserAvatar
                  src={user.userProfile?.avatarUrl}
                  initial={initial}
                  size={36}
                />
              </Pressable>
            )}
          </View>
        </View>
      </View>

      {/* Profile Dropdown Modal (mirrors web ProfileDropdown) */}
      <Modal
        visible={menuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuOpen(false)}
      >
        <Pressable
          className="flex-1 bg-black/20"
          onPress={() => setMenuOpen(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={{ top: insets.top + 56, right: 16 }}
            className="absolute w-56 rounded-xl border border-border bg-card py-1.5 shadow-xl"
          >
            <View className="border-b border-border px-3.5 py-2.5">
              <Text
                numberOfLines={1}
                className="text-sm font-semibold text-foreground"
              >
                {displayName}
              </Text>
              <Text
                numberOfLines={1}
                className="mt-0.5 text-xs text-muted-foreground"
              >
                {user?.data?.email}
              </Text>
            </View>

            <Pressable
              onPress={() => {
                setMenuOpen(false);
                router.push("/profile");
              }}
              className="flex-row items-center gap-2.5 px-3.5 py-2.5 active:bg-muted"
            >
              <User2 size={16} color={iconColor} />
              <Text className="text-sm text-foreground">Profile</Text>
            </Pressable>

            <Pressable
              onPress={() => {
                setMenuOpen(false);
                router.push("/profile?edit=true");
              }}
              className="flex-row items-center gap-2.5 px-3.5 py-2.5 active:bg-muted"
            >
              <Pencil size={16} color={iconColor} />
              <Text className="text-sm text-foreground">Edit Profil</Text>
            </Pressable>

            <View className="my-1 h-px bg-border" />

            <Pressable
              disabled={isLoggingOut}
              onPress={() => {
                setMenuOpen(false);
                void logout();
              }}
              className="flex-row items-center gap-2.5 px-3.5 py-2.5 active:bg-red-50 dark:active:bg-red-950/30"
            >
              <LogOut size={16} color="#ef4444" />
              <Text className="text-sm font-medium text-red-600 dark:text-red-400">
                {isLoggingOut ? "Keluar..." : "Keluar"}
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}
