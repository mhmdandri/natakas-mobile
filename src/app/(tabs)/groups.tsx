import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import {
  Calendar,
  Check,
  Link2,
  Mail,
  Plus,
  RotateCcw,
  Search,
  SearchX,
  Users,
  X,
} from "lucide-react-native";
import { TopNavbar } from "@/components/layout/TopNavbar";
import { GroupCard } from "@/components/groups/GroupCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAuth } from "@/providers/AuthProvider";
import { useModal } from "@/providers/ModalProvider";
import { usePreferences } from "@/providers/PreferencesProvider";
import { useToast } from "@/providers/ToastProvider";
import {
  useAcceptInvitation,
  useDeclineInvitation,
  usePendingInvitations,
  useUserGroups,
} from "@/hooks/useGroupsQuery";
import {
  getActiveGroupMembers,
  getUserGroupRole,
  searchGroups,
} from "@/lib/groupHelpers";
import { getErrorMessage } from "@/lib/api";

export default function GroupsScreen() {
  const params = useLocalSearchParams<{
    accept_token?: string;
    group_id?: string;
  }>();
  const { user } = useAuth();
  const { openModal } = useModal();
  const { isDark } = usePreferences();
  const { toastError, toastSuccess } = useToast();

  const [searchQuery, setSearchQuery] = useState("");
  const handledTokenRef = useRef<string | null>(null);

  const acceptTokenParam =
    typeof params.accept_token === "string" ? params.accept_token.trim() : "";
  const groupIdParam =
    typeof params.group_id === "string" ? params.group_id.trim() : "";

  useEffect(() => {
    if (!acceptTokenParam) return;
    if (handledTokenRef.current === acceptTokenParam) return;
    handledTokenRef.current = acceptTokenParam;
    openModal("joinGroup", {
      initialToken: acceptTokenParam,
      initialGroupId: groupIdParam || undefined,
    });
  }, [acceptTokenParam, groupIdParam, openModal]);

  const groupsQuery = useUserGroups(user?.data?.id);
  const pendingInvitationsQuery = usePendingInvitations(Boolean(user?.data?.id));
  const acceptMutation = useAcceptInvitation();
  const declineMutation = useDeclineInvitation();

  const groups = useMemo(
    () => groupsQuery.data?.data ?? [],
    [groupsQuery.data?.data],
  );
  const pendingInvitations = pendingInvitationsQuery.data ?? [];
  const filteredGroups = useMemo(
    () => searchGroups(groups, searchQuery),
    [groups, searchQuery],
  );

  const isSearchActive = searchQuery.trim().length > 0;
  const isMutating = acceptMutation.isPending || declineMutation.isPending;
  const mutedColor = isDark ? "#a1a1aa" : "#71717a";

  const handleRefresh = () => {
    void groupsQuery.refetch();
    void pendingInvitationsQuery.refetch();
  };

  return (
    <View className="flex-1 bg-background">
      <TopNavbar
        title="Grup"
        description="Kelola grup dan aktivitas keuangan bersama"
        rightAction={{
          id: "join-group",
          label: "Gabung via Kode",
          icon: Link2,
          onPress: () => openModal("joinGroup"),
          variant: "outline",
        }}
      />

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="gap-4 p-4 pb-24"
        refreshControl={
          <RefreshControl
            refreshing={groupsQuery.isRefetching}
            onRefresh={handleRefresh}
            tintColor="#059669"
          />
        }
      >
        {/* Group Search Card */}
        <View className="rounded-xl border border-border bg-card p-4 shadow-sm">
          <View className="relative justify-center">
            <View className="absolute left-3 z-10">
              <Search size={18} color={mutedColor} />
            </View>
            <Input
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Cari grup, tipe, atau anggota..."
              className="h-10 pl-10 pr-9"
            />
            {searchQuery ? (
              <Pressable
                hitSlop={8}
                onPress={() => setSearchQuery("")}
                className="absolute right-2.5 z-10 p-0.5"
              >
                <X size={16} color={mutedColor} />
              </Pressable>
            ) : null}
          </View>
          {isSearchActive && (
            <Text className="mt-2.5 text-xs text-muted-foreground">
              Menampilkan{" "}
              <Text className="font-medium text-foreground">
                {filteredGroups.length}
              </Text>{" "}
              dari{" "}
              <Text className="font-medium text-foreground">
                {groups.length}
              </Text>{" "}
              grup
            </Text>
          )}
        </View>

        {/* Pending Invitations Banner */}
        {pendingInvitations.length > 0 && (
          <View className="gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4 shadow-sm dark:border-emerald-500/30 dark:bg-emerald-500/5">
            <View className="flex-row items-center gap-2">
              <Mail size={16} color="#059669" />
              <Text className="text-base font-semibold text-foreground">
                Undangan Grup Masuk ({pendingInvitations.length})
              </Text>
            </View>

            <View className="gap-2.5">
              {pendingInvitations.map((inv) => {
                let createdText = "";
                if (inv.group_created_at) {
                  const parsed = new Date(inv.group_created_at);
                  if (
                    !Number.isNaN(parsed.getTime()) &&
                    parsed.getUTCFullYear() > 1900
                  ) {
                    createdText = format(parsed, "dd MMM yyyy, HH:mm", {
                      locale: idLocale,
                    });
                  }
                }
                return (
                  <View
                    key={inv.id}
                    className="gap-3 rounded-xl border border-border bg-card p-3"
                  >
                    <View className="gap-1">
                      <View className="flex-row flex-wrap items-center gap-2">
                        <Text className="text-sm font-semibold text-foreground">
                          {inv.group_name}
                        </Text>
                        <Badge variant="outline">{inv.group_type}</Badge>
                        <Badge variant="secondary">
                          {inv.role.charAt(0).toUpperCase() + inv.role.slice(1)}
                        </Badge>
                      </View>
                      <Text className="text-xs text-muted-foreground">
                        Diundang oleh {inv.inviter_name}
                      </Text>
                      {createdText ? (
                        <View className="flex-row items-center gap-1.5">
                          <Calendar size={12} color={mutedColor} />
                          <Text className="text-xs text-muted-foreground">
                            Grup dibuat pada {createdText}
                          </Text>
                        </View>
                      ) : null}
                    </View>

                    <View className="flex-row gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={isMutating}
                        onPress={async () => {
                          try {
                            await declineMutation.mutateAsync(inv.token);
                            toastSuccess("Undangan ditolak");
                          } catch (e) {
                            toastError(
                              getErrorMessage(e, "Gagal menolak undangan."),
                            );
                          }
                        }}
                        className="flex-1"
                      >
                        <X size={14} color={isDark ? "#fafafa" : "#18181b"} />
                        <Text className="text-xs font-medium text-foreground">
                          Tolak
                        </Text>
                      </Button>

                      <Button
                        size="sm"
                        disabled={isMutating}
                        onPress={async () => {
                          try {
                            await acceptMutation.mutateAsync({
                              token: inv.token,
                              group_id: inv.group_id,
                            });
                            toastSuccess("Berhasil bergabung dengan grup");
                          } catch (e) {
                            toastError(
                              getErrorMessage(e, "Gagal menerima undangan."),
                            );
                          }
                        }}
                        className="flex-1"
                      >
                        <Check size={14} color="#ffffff" />
                        <Text className="text-xs font-medium text-white">
                          Terima
                        </Text>
                      </Button>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Group Cards List */}
        {groupsQuery.isLoading ? (
          <View className="gap-4">
            <Skeleton className="h-44 w-full rounded-xl" />
            <Skeleton className="h-44 w-full rounded-xl" />
          </View>
        ) : filteredGroups.length === 0 ? (
          isSearchActive ? (
            <View className="items-center justify-center rounded-xl border border-dashed border-border bg-card py-14 px-6">
              <View className="mb-3 rounded-full bg-muted p-4">
                <SearchX size={28} color={mutedColor} />
              </View>
              <Text className="text-base font-semibold text-foreground">
                Grup tidak ditemukan
              </Text>
              <Text className="mt-1 text-center text-sm text-muted-foreground">
                Tidak ada grup yang sesuai dengan kata kunci pencarian.
              </Text>
              <Button
                variant="outline"
                onPress={() => setSearchQuery("")}
                className="mt-4"
              >
                <RotateCcw size={15} color={isDark ? "#fafafa" : "#18181b"} />
                <Text className="text-sm font-medium text-foreground">
                  Reset Pencarian
                </Text>
              </Button>
            </View>
          ) : (
            <View className="items-center justify-center rounded-xl border border-dashed border-border bg-card py-14 px-6">
              <View className="mb-3 rounded-full bg-emerald-500/10 p-4">
                <Users size={28} color={isDark ? "#34d399" : "#059669"} />
              </View>
              <Text className="text-base font-semibold text-foreground">
                Belum ada grup
              </Text>
              <Text className="mt-1 text-center text-sm text-muted-foreground">
                Buat grup keuangan bersama keluarga, pasangan, atau teman untuk
                mencatat transaksi bersama.
              </Text>
              <Button onPress={() => openModal("group")} className="mt-4">
                <Plus size={16} color="#ffffff" />
                <Text className="text-sm font-medium text-white">
                  Buat Grup Baru
                </Text>
              </Button>
            </View>
          )
        ) : (
          <View className="gap-4">
            {filteredGroups.map((g) => {
              const members = getActiveGroupMembers(g);
              const myRole = getUserGroupRole(g, user?.data?.id);
              const isAdmin = myRole === "owner" || myRole === "admin";
              return (
                <GroupCard
                  key={g.id}
                  group={g}
                  members={members}
                  myRole={myRole}
                  isAdmin={isAdmin}
                  onSelect={() =>
                    router.push({
                      pathname: "/groups/[id]",
                      params: { id: g.id },
                    })
                  }
                />
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
