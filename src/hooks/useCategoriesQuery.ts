import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, list } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";
import type { Category } from "@/types/category";
import type { TransactionType } from "@/types/transaction";

export function useCategories(groupId?: string | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.categories.list(groupId),
    queryFn: () => {
      const qs = groupId ? `?group_id=${encodeURIComponent(groupId)}` : "";
      return list<Category>(`categories${qs}`);
    },
    enabled,
    staleTime: 60_000,
  });
}

export function useCreateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      name: string;
      type: TransactionType;
      color?: string;
      icon: string;
      group_id?: string | null;
    }) => {
      const res = await api<{ data: Category }>("categories", "POST", payload);
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.categories.all });
    },
  });
}

export function useDeleteCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, groupId }: { id: string; groupId?: string | null }) => {
      const qs = groupId ? `?group_id=${encodeURIComponent(groupId)}` : "";
      return api(`categories/${id}${qs}`, "DELETE");
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.categories.all });
    },
  });
}
