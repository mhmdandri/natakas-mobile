import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import {
  Check,
  Copy,
  LogOut,
  Mail,
  UserMinus,
  UserPlus,
  X,
} from "lucide-react-native";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { usePreferences } from "@/providers/PreferencesProvider";
import { useToast } from "@/providers/ToastProvider";
import { getWebOrigin } from "@/lib/api";
import type {
  GroupInvitation,
  GroupMember,
  GroupRole,
} from "@/types/group";

const ROLE_LABELS: Record<GroupRole, string> = {
  owner: "Owner",
  admin: "Admin",
  member: "Member",
};

function canKickMember(
  myRole: GroupRole | undefined,
  targetRole: GroupRole,
  isSelf: boolean,
): boolean {
  if (isSelf || targetRole === "owner") return false;
  if (myRole === "owner") return true;
  if (myRole === "admin" && targetRole === "member") return true;
  return false;
}

type MemberListProps = {
  members: GroupMember[];
  currentUserId?: string;
  myRole?: GroupRole;
  pendingInvitations?: GroupInvitation[];
  onOpenInvite?: () => void;
  onRemoveMember?: (member: GroupMember) => void;
  onRevokeInvitation?: (invitationId: string) => void;
  onLeaveGroup?: () => void;
  isMutating?: boolean;
};

export function MemberList({
  members,
  currentUserId,
  myRole,
  pendingInvitations = [],
  onOpenInvite,
  onRemoveMember,
  onRevokeInvitation,
  onLeaveGroup,
  isMutating = false,
}: MemberListProps) {
  const { isDark } = usePreferences();
  const { toastSuccess } = useToast();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const isAdmin = myRole === "owner" || myRole === "admin";
  const mutedColor = isDark ? "#a1a1aa" : "#71717a";

  const handleCopyInviteLink = async (inv: GroupInvitation) => {
    const link = `${getWebOrigin()}/dashboard/groups?accept_token=${encodeURIComponent(inv.token)}&group_id=${encodeURIComponent(inv.group_id)}`;
    await Clipboard.setStringAsync(link);
    setCopiedId(inv.id);
    toastSuccess("Link undangan disalin");
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <View className="gap-4">
      <View className="rounded-xl border border-border bg-card p-4 shadow-sm">
        <View className="mb-3 flex-row items-center justify-between gap-2">
          <Text className="text-base font-semibold text-foreground">
            Anggota Grup ({members.length})
          </Text>
          {isAdmin && onOpenInvite && (
            <Button
              variant="outline"
              size="sm"
              onPress={onOpenInvite}
              disabled={isMutating}
            >
              <UserPlus size={14} color={isDark ? "#fafafa" : "#18181b"} />
              <Text className="text-xs font-medium text-foreground">
                Undang
              </Text>
            </Button>
          )}
        </View>

        <View className="gap-2.5">
          {members.map((m) => {
            const isSelf = m.user_id === currentUserId;
            const displayName = m.user_name || m.user_email || "Anggota";
            const allowRemove = canKickMember(myRole, m.role, isSelf);

            return (
              <View
                key={m.id}
                className="flex-row items-center justify-between gap-2 rounded-xl border border-border/70 p-2.5"
              >
                <View className="min-w-0 flex-1 flex-row items-center gap-3">
                  <View className="h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/10">
                    <Text className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
                      {displayName.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View className="min-w-0 flex-1">
                    <View className="flex-row items-center gap-1.5">
                      <Text
                        numberOfLines={1}
                        className="shrink text-sm font-medium text-foreground"
                      >
                        {displayName}
                      </Text>
                      {isSelf && (
                        <Text className="text-[11px] text-muted-foreground">
                          (Anda)
                        </Text>
                      )}
                    </View>
                    {m.user_email ? (
                      <Text
                        numberOfLines={1}
                        className="text-xs text-muted-foreground"
                      >
                        {m.user_email}
                      </Text>
                    ) : null}
                  </View>
                </View>

                <View className="flex-row items-center gap-1.5">
                  <Badge
                    variant={m.role === "member" ? "outline" : "secondary"}
                  >
                    {ROLE_LABELS[m.role] ?? m.role}
                  </Badge>
                  {allowRemove && onRemoveMember && (
                    <Pressable
                      disabled={isMutating}
                      hitSlop={6}
                      onPress={() => onRemoveMember(m)}
                      className="h-8 w-8 items-center justify-center rounded-lg active:bg-red-50 dark:active:bg-red-950/30"
                    >
                      <UserMinus size={15} color="#dc2626" />
                    </Pressable>
                  )}
                </View>
              </View>
            );
          })}

          {myRole && myRole !== "owner" && onLeaveGroup && (
            <View className="border-t border-border/70 pt-3">
              <Button
                variant="outline"
                size="sm"
                disabled={isMutating}
                onPress={onLeaveGroup}
              >
                <LogOut size={14} color="#dc2626" />
                <Text className="text-xs font-medium text-red-600 dark:text-red-400">
                  Keluar Grup
                </Text>
              </Button>
            </View>
          )}
        </View>
      </View>

      {isAdmin && pendingInvitations.length > 0 && (
        <View className="rounded-xl border border-border bg-card p-4 shadow-sm">
          <View className="mb-3 flex-row items-center gap-2">
            <Mail size={16} color="#059669" />
            <Text className="text-base font-semibold text-foreground">
              Undangan Tertunda ({pendingInvitations.length})
            </Text>
          </View>
          <View className="gap-2.5">
            {pendingInvitations.map((inv) => (
              <View
                key={inv.id}
                className="flex-row items-center justify-between gap-2 rounded-xl border border-border/70 p-2.5"
              >
                <View className="min-w-0 flex-1">
                  <Text
                    numberOfLines={1}
                    className="text-sm font-medium text-foreground"
                  >
                    {inv.invitee_email}
                  </Text>
                  <Text className="text-xs capitalize text-muted-foreground">
                    Peran: {inv.role}
                  </Text>
                </View>
                <View className="flex-row items-center gap-1">
                  <Pressable
                    hitSlop={6}
                    onPress={() => void handleCopyInviteLink(inv)}
                    className="h-8 w-8 items-center justify-center rounded-lg active:bg-muted"
                  >
                    {copiedId === inv.id ? (
                      <Check size={15} color="#059669" />
                    ) : (
                      <Copy size={15} color={mutedColor} />
                    )}
                  </Pressable>
                  {onRevokeInvitation && (
                    <Pressable
                      disabled={isMutating}
                      hitSlop={6}
                      onPress={() => onRevokeInvitation(inv.id)}
                      className="h-8 w-8 items-center justify-center rounded-lg active:bg-red-50 dark:active:bg-red-950/30"
                    >
                      <X size={15} color="#dc2626" />
                    </Pressable>
                  )}
                </View>
              </View>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}
