import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";
import type {
  CreateSplitBillPayload,
  SettleSharePayload,
  SplitBill,
  SplitBillSummary,
} from "@/types/splitBill";

export function useSplitBills(
  filter: "all" | "open" | "settled",
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.splitBills.list(filter),
    queryFn: async () => {
      const qs = filter === "all" ? "" : `?status=${filter}`;
      const res = await api<{ data?: SplitBill[] }>(`split-bills${qs}`);
      return res.data ?? [];
    },
    enabled,
  });
}

export function useSplitBillSummary(enabled = true) {
  return useQuery({
    queryKey: queryKeys.splitBills.summary,
    queryFn: async () => {
      const res = await api<{ data?: SplitBillSummary }>("split-bills/summary");
      return res.data ?? null;
    },
    enabled,
  });
}

function invalidateSplitBillsAndFinance(
  qc: ReturnType<typeof useQueryClient>,
  includeFinance: boolean,
) {
  void qc.invalidateQueries({ queryKey: queryKeys.splitBills.all });
  if (includeFinance) {
    void qc.invalidateQueries({ queryKey: queryKeys.transactions.all });
    void qc.invalidateQueries({ queryKey: queryKeys.dashboard.all });
    void qc.invalidateQueries({ queryKey: queryKeys.accounts.all });
    void qc.invalidateQueries({ queryKey: queryKeys.reports.all });
    void qc.invalidateQueries({ queryKey: queryKeys.auth.me });
  }
}

export function useCreateSplitBill() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateSplitBillPayload) =>
      api<{ data: SplitBill }>("split-bills", "POST", payload),
    onSuccess: (_data, variables) => {
      invalidateSplitBillsAndFinance(qc, variables.record_expense);
    },
  });
}

export function useSettleSplitBillShare() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      shareId,
      payload,
    }: {
      shareId: string;
      payload: SettleSharePayload;
    }) =>
      api<{ data: SplitBill }>(
        `split-bills/shares/${shareId}/settle`,
        "PUT",
        payload,
      ),
    onSuccess: (_data, variables) => {
      invalidateSplitBillsAndFinance(qc, variables.payload.record_income);
    },
  });
}

export function useGenerateShareLink() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (shareId: string) =>
      api<{ data: { token: string } }>(
        `split-bills/shares/${shareId}/link`,
        "POST",
        {},
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.splitBills.all });
    },
  });
}

export function useDeleteSplitBill() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (billId: string) => api(`split-bills/${billId}`, "DELETE"),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.splitBills.all });
    },
  });
}
