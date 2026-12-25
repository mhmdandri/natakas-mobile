import { formatDistanceToNow } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import {
  ArrowDownLeft,
  ArrowRightLeft,
  ArrowUpRight,
  Bell,
  FolderX,
  Mail,
  Pencil,
  Trash2,
  UserCheck,
  UserMinus,
  UserPlus,
  UserX,
  type LucideIcon,
} from "lucide-react-native";
import type {
  InvitationEffectiveStatus,
  NotificationItem,
} from "@/types/notification";

export type NotificationVisual = {
  icon: LucideIcon;
  iconBgClass: string;
  iconColor: string;
};

export function getNotificationVisual(
  item: NotificationItem,
  dark = false,
): NotificationVisual {
  switch (item.type) {
    case "group_invitation":
      return {
        icon: Mail,
        iconBgClass: "bg-emerald-500/15 dark:bg-emerald-500/20",
        iconColor: dark ? "#34d399" : "#059669",
      };
    case "invitation_accepted":
      return {
        icon: UserCheck,
        iconBgClass: "bg-emerald-500/15 dark:bg-emerald-500/20",
        iconColor: dark ? "#34d399" : "#059669",
      };
    case "invitation_declined":
      return {
        icon: UserX,
        iconBgClass: "bg-amber-500/15 dark:bg-amber-500/20",
        iconColor: dark ? "#fbbf24" : "#d97706",
      };
    case "group_member_joined":
      return {
        icon: UserPlus,
        iconBgClass: "bg-sky-500/15 dark:bg-sky-500/20",
        iconColor: dark ? "#38bdf8" : "#0284c7",
      };
    case "group_transaction_created": {
      if (item.metadata?.is_transfer) {
        return {
          icon: ArrowRightLeft,
          iconBgClass: "bg-indigo-500/15 dark:bg-indigo-500/20",
          iconColor: dark ? "#818cf8" : "#4f46e5",
        };
      }
      if (item.metadata?.transaction_type === "income") {
        return {
          icon: ArrowDownLeft,
          iconBgClass: "bg-emerald-500/15 dark:bg-emerald-500/20",
          iconColor: dark ? "#34d399" : "#059669",
        };
      }
      return {
        icon: ArrowUpRight,
        iconBgClass: "bg-rose-500/15 dark:bg-rose-500/20",
        iconColor: dark ? "#fb7185" : "#e11d48",
      };
    }
    case "group_transaction_updated":
      return {
        icon: Pencil,
        iconBgClass: "bg-blue-500/15 dark:bg-blue-500/20",
        iconColor: dark ? "#60a5fa" : "#2563eb",
      };
    case "group_transaction_deleted":
      return {
        icon: Trash2,
        iconBgClass: "bg-rose-500/15 dark:bg-rose-500/20",
        iconColor: dark ? "#fb7185" : "#e11d48",
      };
    case "group_member_removed":
      return {
        icon: UserMinus,
        iconBgClass: "bg-red-500/15 dark:bg-red-500/20",
        iconColor: dark ? "#f87171" : "#dc2626",
      };
    case "group_deleted":
      return {
        icon: FolderX,
        iconBgClass: "bg-red-500/15 dark:bg-red-500/20",
        iconColor: dark ? "#f87171" : "#dc2626",
      };
    default:
      return {
        icon: Bell,
        iconBgClass: "bg-muted",
        iconColor: dark ? "#a1a1aa" : "#71717a",
      };
  }
}

export function formatRelativeNotificationTime(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return "";
  try {
    return formatDistanceToNow(parsed, {
      addSuffix: true,
      locale: idLocale,
    });
  } catch {
    return "";
  }
}

export function isActionableInvitationNotification(
  item: NotificationItem,
): boolean {
  if (item.type !== "group_invitation") return false;
  const status = item.metadata?.invitation_status;
  const token = item.metadata?.invitation_token;
  return status === "pending" && typeof token === "string" && token.trim() !== "";
}

export function getInvitationStatusBadge(
  status?: InvitationEffectiveStatus,
): { label: string; bgClass: string; textClass: string } | null {
  switch (status) {
    case "accepted":
      return {
        label: "Diterima",
        bgClass:
          "border-emerald-200 bg-emerald-50 dark:border-emerald-800/60 dark:bg-emerald-950/40",
        textClass: "text-emerald-700 dark:text-emerald-300",
      };
    case "declined":
      return {
        label: "Ditolak",
        bgClass:
          "border-amber-200 bg-amber-50 dark:border-amber-800/60 dark:bg-amber-950/40",
        textClass: "text-amber-700 dark:text-amber-300",
      };
    case "revoked":
      return {
        label: "Dibatalkan",
        bgClass:
          "border-zinc-200 bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800",
        textClass: "text-zinc-600 dark:text-zinc-300",
      };
    case "expired":
      return {
        label: "Kedaluwarsa",
        bgClass:
          "border-zinc-200 bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800",
        textClass: "text-zinc-600 dark:text-zinc-300",
      };
    case "deleted":
      return {
        label: "Grup Dihapus",
        bgClass:
          "border-red-200 bg-red-50 dark:border-red-800/60 dark:bg-red-950/40",
        textClass: "text-red-700 dark:text-red-300",
      };
    default:
      return null;
  }
}

export function formatUnreadBadge(count: number): string {
  if (count > 99) return "99+";
  return String(Math.max(0, count));
}
