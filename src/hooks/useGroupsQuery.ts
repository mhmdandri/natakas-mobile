import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, Failure, list } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";
import type {
  GroupDetailResponse,
  GroupInvitation,
  GroupListResponse,
  GroupPayload,
  InvitationPreview,
  PendingInvitation,
} from "@/types/group";

export function useUserGroups(userId?: string) {
  return useQuery({
    queryKey: queryKeys.groups.byUser(userId ?? ""),
    queryFn: async () => {
      try {
        const res = await api<GroupListResponse>(`groups/user/${userId}`);
        return {
          data: res.data ?? [],
          summary: res.summary,
        };
      } catch (e) {
        if (e instanceof Failure && e.status === 404) {
          return { data: [], summary: undefined };
        }
        throw e;
      }
    },
    enabled: Boolean(userId),
  });
}

export function useGroupDetail(groupId?: string) {
  return useQuery({
    queryKey: queryKeys.groups.detail(groupId ?? ""),
    queryFn: async () => {
      const res = await api<GroupDetailResponse>(`groups/${groupId}`);
      return res.data;
    },
    enabled: Boolean(groupId),
  });
}

export function usePendingInvitations(enabled = true) {
  return useQuery({
    queryKey: queryKeys.invitations.pending,
    queryFn: () => list<PendingInvitation>("invitations/pending"),
    enabled,
  });
}

export function useGroupInvitations(groupId?: string, enabled = false) {
  return useQuery({
    queryKey: queryKeys.invitations.byGroup(groupId ?? ""),
    queryFn: () => list<GroupInvitation>(`invitations/group/${groupId}`),
    enabled: Boolean(groupId) && enabled,
  });
}

export function useInvitationPreview(
  token: string,
  groupId?: string,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.invitations.preview(token, groupId),
    queryFn: async () => {
      const params = new URLSearchParams({ token });
      if (groupId) params.set("group_id", groupId);
      const res = await api<{ data: InvitationPreview }>(
        `invitations/preview?${params.toString()}`,
      );
      return res.data;
    },
    enabled: enabled && token.length >= 8,
    retry: false,
  });
}

export function useCreateGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: GroupPayload) =>
      api<GroupDetailResponse>("groups", "POST", payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.groups.all });
      void qc.invalidateQueries({ queryKey: queryKeys.reports.all });
      void qc.invalidateQueries({ queryKey: queryKeys.auth.me });
    },
  });
}

export function useUpdateGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: GroupPayload }) =>
      api<GroupDetailResponse>(`groups/${id}`, "PUT", payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.groups.all });
      void qc.invalidateQueries({ queryKey: queryKeys.transactions.all });
      void qc.invalidateQueries({ queryKey: queryKeys.reports.all });
    },
  });
}

export function useDeleteGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (groupId: string) => api(`groups/${groupId}`, "DELETE"),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.groups.all });
      void qc.invalidateQueries({ queryKey: queryKeys.accounts.all });
      void qc.invalidateQueries({ queryKey: queryKeys.reports.all });
      void qc.invalidateQueries({ queryKey: queryKeys.auth.me });
    },
  });
}

export function useInviteMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      group_id: string;
      invitee_email: string;
      role: "admin" | "member";
    }) =>
      api<{ data: GroupInvitation; email_sent?: boolean }>(
        "invitations",
        "POST",
        payload,
      ),
    onSuccess: (_res, variables) => {
      void qc.invalidateQueries({
        queryKey: queryKeys.invitations.byGroup(variables.group_id),
      });
    },
  });
}

export function useRevokeInvitation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (invitationId: string) =>
      api(`invitations/${invitationId}`, "DELETE"),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.invitations.all });
    },
  });
}

export function useAcceptInvitation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { token: string; group_id?: string }) =>
      api("invitations/accept", "POST", payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.groups.all });
      void qc.invalidateQueries({ queryKey: queryKeys.invitations.all });
      void qc.invalidateQueries({ queryKey: queryKeys.notifications.all });
      void qc.invalidateQueries({ queryKey: queryKeys.reports.all });
      void qc.invalidateQueries({ queryKey: queryKeys.auth.me });
    },
  });
}

export function useDeclineInvitation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (token: string) =>
      api("invitations/decline", "POST", { token }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.invitations.all });
      void qc.invalidateQueries({ queryKey: queryKeys.notifications.all });
    },
  });
}

export function useRemoveGroupMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      groupId,
      memberUserId,
    }: {
      groupId: string;
      memberUserId: string;
    }) => api(`groups/${groupId}/members/${memberUserId}`, "DELETE"),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.groups.all });
      void qc.invalidateQueries({ queryKey: queryKeys.reports.all });
    },
  });
}
