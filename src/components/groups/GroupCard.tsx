import { Pressable, Text, View } from "react-native";
import { ChevronRight, Users } from "lucide-react-native";
import { Badge } from "@/components/ui/Badge";
import { usePreferences } from "@/providers/PreferencesProvider";
import type { Group, GroupMember, GroupRole } from "@/types/group";

const ROLE_LABELS: Record<GroupRole, string> = {
  owner: "Owner",
  admin: "Admin",
  member: "Member",
};

type GroupCardProps = {
  group: Group;
  members: GroupMember[];
  myRole?: GroupRole;
  isAdmin: boolean;
  onSelect: () => void;
};

export function GroupCard({
  group,
  members,
  myRole,
  isAdmin,
  onSelect,
}: GroupCardProps) {
  const { isDark } = usePreferences();
  const memberCount = members.length;
  const roleLabel = myRole ? ROLE_LABELS[myRole] : isAdmin ? "Admin" : "Member";
  const typeLabel = group.type.trim() || "-";

  return (
    <Pressable
      onPress={onSelect}
      className="rounded-xl border border-border bg-card p-5 shadow-sm active:opacity-90"
    >
      <View className="mb-4 flex-row items-start justify-between gap-3">
        <View className="min-w-0 flex-1 flex-row items-start gap-3">
          <View className="rounded-xl bg-emerald-500/10 p-3">
            <Users size={22} color={isDark ? "#34d399" : "#059669"} />
          </View>
          <View className="min-w-0 flex-1">
            <View className="flex-row flex-wrap items-center gap-2">
              <Text
                numberOfLines={1}
                className="text-base font-semibold text-foreground"
              >
                {group.name}
              </Text>
              {isAdmin && <Badge variant="secondary">{roleLabel}</Badge>}
            </View>
            <Text className="mt-1 text-sm text-muted-foreground">
              Tipe: {typeLabel}
            </Text>
          </View>
        </View>
        <ChevronRight size={18} color={isDark ? "#a1a1aa" : "#71717a"} />
      </View>

      <View className="gap-2">
        <View className="flex-row items-center justify-between">
          <Text className="text-sm text-muted-foreground">Anggota Aktif</Text>
          <Text className="text-sm text-foreground">{memberCount}</Text>
        </View>
        <View className="flex-row items-center justify-between">
          <Text className="text-sm text-muted-foreground">Peran Anda</Text>
          <Text className="text-sm text-foreground">{roleLabel}</Text>
        </View>
      </View>

      <View className="mt-4 flex-row items-center justify-between border-t border-border pt-4">
        <View className="flex-row">
          {members.slice(0, 3).map((m, idx) => {
            const displayName = m.user_name || m.user_email || m.user_id;
            return (
              <View
                key={m.id}
                style={{ marginLeft: idx === 0 ? 0 : -8 }}
                className="h-8 w-8 items-center justify-center rounded-full border-2 border-card bg-emerald-600"
              >
                <Text className="text-xs font-medium text-white">
                  {displayName.charAt(0).toUpperCase()}
                </Text>
              </View>
            );
          })}
          {members.length > 3 && (
            <View
              style={{ marginLeft: -8 }}
              className="h-8 w-8 items-center justify-center rounded-full border-2 border-card bg-muted"
            >
              <Text className="text-xs text-muted-foreground">
                +{members.length - 3}
              </Text>
            </View>
          )}
        </View>
        <Text className="text-sm text-muted-foreground">
          {memberCount} anggota
        </Text>
      </View>
    </Pressable>
  );
}
