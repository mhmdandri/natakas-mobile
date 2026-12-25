import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";
import type { FinancialReportResponse } from "@/types/report";

export function useFinancialReport(
  params: { startDate?: string; endDate?: string; months?: number },
  enabled = true,
) {
  const months = params.months ?? 6;
  return useQuery({
    queryKey: queryKeys.reports.financial(
      params.startDate,
      params.endDate,
      months,
    ),
    queryFn: async () => {
      const qs = new URLSearchParams();
      qs.set("months", String(months));
      if (params.startDate) qs.set("start_date", params.startDate);
      if (params.endDate) qs.set("end_date", params.endDate);
      const res = await api<FinancialReportResponse>(
        `reports/financial?${qs.toString()}`,
      );
      return res.data;
    },
    enabled,
    placeholderData: keepPreviousData,
  });
}
