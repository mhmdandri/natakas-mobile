import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";
import type { FinancialReportResponse } from "@/types/report";

export type ReportPeriodPreset =
  | "this_period"
  | "last_period"
  | "this_year"
  | "custom";

export function useFinancialReport(
  params: {
    preset?: ReportPeriodPreset;
    startDate?: string;
    endDate?: string;
    months?: number;
  },
  enabled = true,
) {
  const months = params.months ?? 6;
  const preset = params.preset ?? "this_period";
  const isCustom =
    preset === "custom" && Boolean(params.startDate || params.endDate);

  return useQuery({
    queryKey: queryKeys.reports.financial(
      isCustom ? "custom" : preset,
      isCustom ? params.startDate : undefined,
      isCustom ? params.endDate : undefined,
      months,
    ),
    queryFn: async () => {
      const qs = new URLSearchParams();
      qs.set("months", String(months));
      if (isCustom) {
        if (params.startDate) qs.set("start_date", params.startDate);
        if (params.endDate) qs.set("end_date", params.endDate);
      } else {
        qs.set("preset", preset === "custom" ? "this_period" : preset);
      }
      const res = await api<FinancialReportResponse>(
        `reports/financial?${qs.toString()}`,
      );
      return res.data;
    },
    enabled,
    placeholderData: keepPreviousData,
  });
}
