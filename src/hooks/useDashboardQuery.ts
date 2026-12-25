import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";
import type { DashboardSummaryResponse } from "@/types/dashboard";

export function useDashboardSummary(enabled = true, months = 6) {
  return useQuery({
    queryKey: queryKeys.dashboard.summary(months),
    queryFn: async () => {
      const res = await api<DashboardSummaryResponse>(
        `dashboard/summary?months=${months}`,
      );
      return res.data;
    },
    enabled,
  });
}
