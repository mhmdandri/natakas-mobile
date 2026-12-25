import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, Failure } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";
import type {
  Account,
  AccountListResponse,
  AccountPayload,
  EditAccountPayload,
} from "@/types/account";

export function useUserAccounts(userId?: string) {
  return useQuery({
    queryKey: queryKeys.accounts.byUser(userId ?? ""),
    queryFn: async () => {
      try {
        const res = await api<AccountListResponse>(`accounts/user/${userId}`);
        return {
          data: res.data ?? [],
          summary: res.summary ?? [],
        };
      } catch (e) {
        if (e instanceof Failure && e.status === 404) {
          return { data: [], summary: [] };
        }
        throw e;
      }
    },
    enabled: Boolean(userId),
  });
}

export function useCreateAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: AccountPayload) =>
      api<{ data: Account }>("accounts", "POST", payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.accounts.all });
      void qc.invalidateQueries({ queryKey: queryKeys.dashboard.all });
      void qc.invalidateQueries({ queryKey: queryKeys.reports.all });
      void qc.invalidateQueries({ queryKey: queryKeys.groups.all });
      void qc.invalidateQueries({ queryKey: queryKeys.auth.me });
    },
  });
}

export function useUpdateAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: EditAccountPayload;
    }) => api<{ data: Account }>(`accounts/${id}`, "PUT", payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.accounts.all });
      void qc.invalidateQueries({ queryKey: queryKeys.dashboard.all });
      void qc.invalidateQueries({ queryKey: queryKeys.reports.all });
      void qc.invalidateQueries({ queryKey: queryKeys.groups.all });
    },
  });
}

export function useDeleteAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api(`accounts/${id}`, "DELETE"),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.accounts.all });
      void qc.invalidateQueries({ queryKey: queryKeys.dashboard.all });
      void qc.invalidateQueries({ queryKey: queryKeys.reports.all });
      void qc.invalidateQueries({ queryKey: queryKeys.groups.all });
      void qc.invalidateQueries({ queryKey: queryKeys.auth.me });
    },
  });
}
