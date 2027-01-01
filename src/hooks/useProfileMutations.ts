import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";
import type { Profile, ProfileUpdatePayload } from "@/types/profile";

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: ProfileUpdatePayload) =>
      api<{ data: Profile }>("profile", "PUT", payload),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({ queryKey: queryKeys.auth.me });
      if (variables.period_start_day !== undefined) {
        void qc.invalidateQueries({ queryKey: queryKeys.dashboard.all });
        void qc.invalidateQueries({ queryKey: queryKeys.transactions.all });
        void qc.invalidateQueries({ queryKey: queryKeys.reports.all });
      }
    },
  });
}

export function useUploadAvatar() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (formData: FormData) =>
      api<{ data: Profile }>("profile/avatar", "POST", formData),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.auth.me });
    },
  });
}

export function useDeleteAvatar() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api<{ data: Profile }>("profile/avatar", "DELETE"),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.auth.me });
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (payload: {
      old_password: string;
      new_password: string;
      confirm_password: string;
    }) =>
      api<{ message?: string; reauth_required?: boolean }>(
        "users/password",
        "PUT",
        payload,
      ),
  });
}
