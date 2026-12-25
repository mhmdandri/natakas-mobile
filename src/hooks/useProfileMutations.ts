import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";
import type { Profile, ProfileUpdatePayload } from "@/types/profile";

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: ProfileUpdatePayload) =>
      api<{ data: Profile }>("profile", "PUT", payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.auth.me });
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
    }) => api("users/password", "PUT", payload),
  });
}
