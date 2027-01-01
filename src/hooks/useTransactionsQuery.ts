import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { api, Failure } from "@/lib/api";
import { queryKeys, type TransactionQueryFilters } from "@/lib/queryKeys";
import type {
  Transaction,
  TransactionListResponse,
  TransactionPayload,
} from "@/types/transaction";
import type { TransferRequest, TransferResponse } from "@/types/transfer";

function buildQueryString(filters?: TransactionQueryFilters): string {
  const params = new URLSearchParams();
  if (filters?.startDate) params.set("start_date", filters.startDate);
  if (filters?.endDate) params.set("end_date", filters.endDate);
  if (filters?.type && filters.type !== "all") params.set("type", filters.type);
  if (filters?.scope && filters.scope !== "all")
    params.set("scope", filters.scope);
  if (filters?.q?.trim()) params.set("q", filters.q.trim());
  if (filters?.page) params.set("page", String(filters.page));
  if (filters?.limit) params.set("limit", String(filters.limit));
  const str = params.toString();
  return str ? `?${str}` : "";
}

export function useUserTransactions(
  userId?: string,
  filters?: TransactionQueryFilters,
) {
  return useQuery({
    queryKey: queryKeys.transactions.byUser(userId ?? "", filters),
    queryFn: async () => {
      try {
        return await api<TransactionListResponse>(
          `transactions/user/${userId}${buildQueryString(filters)}`,
        );
      } catch (e) {
        if (e instanceof Failure && e.status === 404) {
          return {
            data: [],
            summary: { totalCount: 0, totalIncome: 0, totalExpense: 0 },
            pagination: {
              page: filters?.page ?? 1,
              limit: filters?.limit ?? 10,
              total_items: 0,
              total_pages: 0,
            },
          } satisfies TransactionListResponse;
        }
        throw e;
      }
    },
    enabled: Boolean(userId),
    placeholderData: keepPreviousData,
  });
}

export function useAccountTransactions(accountId?: string | null) {
  return useQuery({
    queryKey: queryKeys.transactions.byAccount(accountId ?? ""),
    queryFn: async () => {
      try {
        const res = await api<{ data?: Transaction[] }>(
          `transactions/account/${accountId}`,
        );
        return res.data ?? [];
      } catch (e) {
        if (e instanceof Failure && e.status === 404) return [];
        throw e;
      }
    },
    enabled: Boolean(accountId),
  });
}

export function useGroupTransactions(
  groupId?: string,
  filters?: TransactionQueryFilters,
) {
  return useQuery({
    queryKey: queryKeys.transactions.byGroup(groupId ?? "", filters),
    queryFn: async () => {
      try {
        return await api<TransactionListResponse>(
          `transactions/group/${groupId}${buildQueryString(filters)}`,
        );
      } catch (e) {
        if (e instanceof Failure && e.status === 404) {
          return {
            data: [],
            summary: { totalCount: 0, totalIncome: 0, totalExpense: 0 },
            pagination: {
              page: filters?.page ?? 1,
              limit: filters?.limit ?? 5,
              total_items: 0,
              total_pages: 0,
            },
          } satisfies TransactionListResponse;
        }
        throw e;
      }
    },
    enabled: Boolean(groupId),
    placeholderData: keepPreviousData,
  });
}

function invalidateFinancialData(qc: ReturnType<typeof useQueryClient>) {
  void qc.invalidateQueries({ queryKey: queryKeys.transactions.all });
  void qc.invalidateQueries({ queryKey: queryKeys.dashboard.all });
  void qc.invalidateQueries({ queryKey: queryKeys.accounts.all });
  void qc.invalidateQueries({ queryKey: queryKeys.reports.all });
  void qc.invalidateQueries({ queryKey: queryKeys.groups.all });
  void qc.invalidateQueries({ queryKey: queryKeys.auth.me });
}

export function useCreateTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: TransactionPayload | FormData) =>
      api("transactions", "POST", payload),
    onSuccess: () => invalidateFinancialData(qc),
  });
}

export function useUpdateTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: TransactionPayload | FormData;
    }) => api(`transactions/${id}`, "PUT", payload),
    onSuccess: () => invalidateFinancialData(qc),
  });
}

export function useDeleteTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api(`transactions/${id}`, "DELETE"),
    onSuccess: () => invalidateFinancialData(qc),
  });
}

export function useCreateTransfer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: TransferRequest) =>
      api<TransferResponse>("transactions/transfer", "POST", payload),
    onSuccess: () => invalidateFinancialData(qc),
  });
}

export function useTransferDetail(transactionId?: string | null) {
  return useQuery({
    queryKey: ["transactions", "transfer", transactionId ?? ""] as const,
    queryFn: () =>
      api<TransferResponse>(`transactions/transfer/${transactionId}`),
    enabled: Boolean(transactionId),
  });
}

export function useUpdateTransfer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: TransferRequest;
    }) => api<TransferResponse>(`transactions/transfer/${id}`, "PUT", payload),
    onSuccess: () => invalidateFinancialData(qc),
  });
}
