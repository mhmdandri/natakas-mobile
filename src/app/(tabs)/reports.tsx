import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { Calendar, Download, User, Users } from "lucide-react-native";
import { TopNavbar } from "@/components/layout/TopNavbar";
import { ReportBreakdownSection } from "@/components/reports/ReportBreakdownSection";
import { TransactionDateFilterDialog } from "@/components/transactions/TransactionDateFilterDialog";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAuth } from "@/providers/AuthProvider";
import { usePreferences } from "@/providers/PreferencesProvider";
import { useToast } from "@/providers/ToastProvider";
import { useFinancialReport } from "@/hooks/useReportsQuery";
import { formatMoney } from "@/lib/accountHelpers";
import { exportFinancialReportCsv } from "@/lib/export";
import { getErrorMessage } from "@/lib/api";

type PeriodPreset =
  | "this_month"
  | "last_month"
  | "last_3_months"
  | "this_year"
  | "custom";

const pad2 = (n: number) => String(n).padStart(2, "0");
const toDateStr = (d: Date) =>
  `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

function buildPresetDateRange(preset: Exclude<PeriodPreset, "custom">) {
  const now = new Date();
  switch (preset) {
    case "this_month":
      return {};
    case "last_month": {
      const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const end = new Date(now.getFullYear(), now.getMonth(), 0);
      return { start: toDateStr(start), end: toDateStr(end) };
    }
    case "last_3_months": {
      const start = new Date(now.getFullYear(), now.getMonth() - 2, 1);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      return { start: toDateStr(start), end: toDateStr(end) };
    }
    case "this_year": {
      const start = new Date(now.getFullYear(), 0, 1);
      const end = new Date(now.getFullYear(), 11, 31);
      return { start: toDateStr(start), end: toDateStr(end) };
    }
  }
}

const PRESET_OPTIONS: {
  id: Exclude<PeriodPreset, "custom">;
  label: string;
}[] = [
  { id: "this_month", label: "Bulan Ini" },
  { id: "last_month", label: "Bulan Lalu" },
  { id: "last_3_months", label: "3 Bulan" },
  { id: "this_year", label: "Tahun Ini" },
];

export default function ReportsScreen() {
  const { user } = useAuth();
  const { isDark } = usePreferences();
  const { toastError, toastSuccess } = useToast();

  const [periodPreset, setPeriodPreset] = useState<PeriodPreset>("this_month");
  const [dateRange, setDateRange] = useState<{ start?: string; end?: string }>(
    {},
  );
  const [showDateModal, setShowDateModal] = useState(false);
  const [draftStart, setDraftStart] = useState("");
  const [draftEnd, setDraftEnd] = useState("");

  const [activeScope, setActiveScope] = useState<"personal" | "group">(
    "personal",
  );
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);

  const reportQuery = useFinancialReport(
    { startDate: dateRange.start, endDate: dateRange.end, months: 6 },
    Boolean(user?.data?.id),
  );

  const reportData = reportQuery.data;
  const showSkeleton = reportQuery.isLoading && !reportData;
  const isRefreshing = reportQuery.isFetching && !showSkeleton;

  const hasPersonal = Boolean(reportData?.personal);
  const groupReports = useMemo(
    () => reportData?.groups ?? [],
    [reportData?.groups],
  );
  const hasGroups = groupReports.length > 0;
  const showDualTabs = hasPersonal && hasGroups;

  const effectiveScope: "personal" | "group" = showDualTabs
    ? activeScope
    : hasGroups && !hasPersonal
      ? "group"
      : "personal";

  const activeGroupReport = useMemo(() => {
    if (!hasGroups) return null;
    return (
      groupReports.find((g) => g.group_id === selectedGroupId) ??
      groupReports[0]
    );
  }, [groupReports, hasGroups, selectedGroupId]);

  const isDateRangeInvalid =
    draftStart.length > 0 && draftEnd.length > 0 && draftEnd < draftStart;

  const handleSelectPreset = (preset: Exclude<PeriodPreset, "custom">) => {
    setPeriodPreset(preset);
    setDateRange(buildPresetDateRange(preset));
  };

  const handleOpenCustomDate = () => {
    setDraftStart(dateRange.start ?? reportData?.period.start_date ?? "");
    setDraftEnd(dateRange.end ?? reportData?.period.end_date ?? "");
    setShowDateModal(true);
  };

  const handleApplyCustom = () => {
    const nextRange = {
      start: draftStart || undefined,
      end: draftEnd || undefined,
    };
    setPeriodPreset(nextRange.start || nextRange.end ? "custom" : "this_month");
    setDateRange(nextRange);
    setShowDateModal(false);
  };

  const handleResetCustom = () => {
    setDraftStart("");
    setDraftEnd("");
    setPeriodPreset("this_month");
    setDateRange({});
    setShowDateModal(false);
  };

  const handleExportCsv = async () => {
    if (!reportData) return;
    try {
      if (effectiveScope === "group" && activeGroupReport) {
        await exportFinancialReportCsv({
          title: `Grup ${activeGroupReport.group_name}`,
          period: reportData.period,
          report: activeGroupReport,
        });
        toastSuccess(`Laporan grup ${activeGroupReport.group_name} siap dibagikan`);
        return;
      }
      if (reportData.personal) {
        await exportFinancialReportCsv({
          title: "Pribadi",
          period: reportData.period,
          report: reportData.personal,
        });
        toastSuccess("Laporan keuangan pribadi siap dibagikan");
      }
    } catch (e) {
      toastError(getErrorMessage(e, "Gagal mengekspor CSV."));
    }
  };

  const fgColor = isDark ? "#fafafa" : "#18181b";
  const mutedColor = isDark ? "#a1a1aa" : "#71717a";

  return (
    <View className="flex-1 bg-background">
      <TopNavbar
        title="Laporan Keuangan"
        description="Ringkasan pemasukan, pengeluaran, dan arus kas pribadi maupun grup"
      />

      <ScrollView
        contentContainerClassName="gap-4 p-4 pb-24"
        refreshControl={
          <RefreshControl
            refreshing={reportQuery.isRefetching}
            onRefresh={() => void reportQuery.refetch()}
            tintColor="#059669"
          />
        }
      >
        {/* Period Controls Card (2-col grid matching mobile web ReportsPage) */}
        <View className="rounded-xl border border-border bg-card p-4 shadow-sm">
          <View className="gap-2">
            <View className="flex-row gap-2">
              {PRESET_OPTIONS.slice(0, 2).map((opt) => (
                <Button
                  key={opt.id}
                  size="sm"
                  variant={periodPreset === opt.id ? "default" : "outline"}
                  label={opt.label}
                  onPress={() => handleSelectPreset(opt.id)}
                  disabled={showSkeleton || isRefreshing}
                  className="flex-1"
                />
              ))}
            </View>

            <View className="flex-row gap-2">
              {PRESET_OPTIONS.slice(2, 4).map((opt) => (
                <Button
                  key={opt.id}
                  size="sm"
                  variant={periodPreset === opt.id ? "default" : "outline"}
                  label={opt.label}
                  onPress={() => handleSelectPreset(opt.id)}
                  disabled={showSkeleton || isRefreshing}
                  className="flex-1"
                />
              ))}
            </View>

            <View className="flex-row gap-2">
              <Button
                size="sm"
                variant={periodPreset === "custom" ? "default" : "outline"}
                onPress={handleOpenCustomDate}
                disabled={showSkeleton || isRefreshing}
                className="flex-1"
              >
                <Calendar
                  size={14}
                  color={periodPreset === "custom" ? "#ffffff" : fgColor}
                />
                <Text
                  numberOfLines={1}
                  className={`text-xs font-medium ${
                    periodPreset === "custom" ? "text-white" : "text-foreground"
                  }`}
                >
                  {periodPreset === "custom" && reportData?.period.label
                    ? reportData.period.label
                    : "Pilih Tanggal"}
                </Text>
              </Button>

              <Button
                size="sm"
                variant="outline"
                onPress={() => void handleExportCsv()}
                disabled={showSkeleton || isRefreshing || !reportData}
                className="flex-1"
              >
                <Download size={14} color={fgColor} />
                <Text className="text-xs font-medium text-foreground">
                  Export CSV
                </Text>
              </Button>
            </View>
          </View>

          {reportData?.period.label ? (
            <View className="mt-3 flex-row items-center justify-between border-t border-border/60 pt-2.5">
              <View className="flex-row items-center gap-1.5">
                {isRefreshing && (
                  <ActivityIndicator size="small" color="#059669" />
                )}
                <Text className="text-xs text-muted-foreground">
                  Periode aktif
                </Text>
              </View>
              <Text className="text-xs font-medium text-foreground">
                {reportData.period.label}
              </Text>
            </View>
          ) : null}
        </View>

        {reportQuery.isError && !showSkeleton && (
          <View className="flex-row items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-500/30 dark:bg-red-500/10">
            <Text className="flex-1 text-sm text-red-700 dark:text-red-300">
              Gagal memuat laporan keuangan
            </Text>
            <Button
              variant="outline"
              size="sm"
              label="Coba lagi"
              onPress={() => void reportQuery.refetch()}
            />
          </View>
        )}

        {showSkeleton ? (
          <View className="gap-4">
            <Skeleton className="h-28 w-full rounded-xl" />
            <View className="flex-row gap-3">
              <Skeleton className="h-24 flex-1 rounded-xl" />
              <Skeleton className="h-24 flex-1 rounded-xl" />
            </View>
            <Skeleton className="h-60 w-full rounded-xl" />
            <Skeleton className="h-60 w-full rounded-xl" />
          </View>
        ) : reportData ? (
          <>
            {/* Scope Switcher */}
            {showDualTabs && (
              <View className="flex-row gap-1.5 rounded-xl border border-border bg-muted/50 p-1">
                <Pressable
                  onPress={() => setActiveScope("personal")}
                  className={`will-change-variable flex-1 flex-row items-center justify-center gap-2 rounded-lg py-2 ${
                    effectiveScope === "personal" ? "bg-background shadow-sm" : ""
                  }`}
                >
                  <User
                    size={15}
                    color={effectiveScope === "personal" ? fgColor : mutedColor}
                  />
                  <Text
                    className={`text-sm font-medium ${
                      effectiveScope === "personal"
                        ? "text-foreground"
                        : "text-muted-foreground"
                    }`}
                  >
                    Pribadi
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setActiveScope("group")}
                  className={`will-change-variable flex-1 flex-row items-center justify-center gap-2 rounded-lg py-2 ${
                    effectiveScope === "group" ? "bg-background shadow-sm" : ""
                  }`}
                >
                  <Users
                    size={15}
                    color={effectiveScope === "group" ? fgColor : mutedColor}
                  />
                  <Text
                    className={`text-sm font-medium ${
                      effectiveScope === "group"
                        ? "text-foreground"
                        : "text-muted-foreground"
                    }`}
                  >
                    Grup
                  </Text>
                  <Badge variant="secondary">{groupReports.length}</Badge>
                </Pressable>
              </View>
            )}

            {/* Personal Report */}
            {effectiveScope === "personal" && reportData.personal && (
              <View className="gap-4">
                {!showDualTabs && (
                  <View className="flex-row items-center gap-2">
                    <User size={16} color="#059669" />
                    <Text className="text-base font-semibold text-foreground">
                      Laporan Keuangan Pribadi
                    </Text>
                  </View>
                )}
                <ReportBreakdownSection
                  report={reportData.personal}
                  periodLabel={reportData.period.label}
                  isRefreshing={isRefreshing}
                />
              </View>
            )}

            {/* Group Reports */}
            {effectiveScope === "group" && hasGroups && (
              <View className="gap-4">
                {groupReports.length > 1 && (
                  <View className="gap-2.5">
                    <View className="flex-row items-center justify-between">
                      <View className="flex-row items-center gap-2">
                        <Users size={16} color="#059669" />
                        <Text className="text-base font-semibold text-foreground">
                          Pilih Grup
                        </Text>
                      </View>
                      <Text className="text-xs text-muted-foreground">
                        {groupReports.length} grup aktif
                      </Text>
                    </View>

                    <View className="gap-2.5">
                      {groupReports.map((g) => {
                        const selected =
                          activeGroupReport?.group_id === g.group_id;
                        return (
                          <Pressable
                            key={g.group_id}
                            onPress={() => setSelectedGroupId(g.group_id)}
                            className={`gap-1.5 rounded-xl border p-3.5 ${
                              selected
                                ? "border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/30"
                                : "border-border bg-card"
                            }`}
                          >
                            <View className="flex-row items-center justify-between gap-2">
                              <Text
                                numberOfLines={1}
                                className="flex-1 text-sm font-semibold text-foreground"
                              >
                                {g.group_name}
                              </Text>
                              <Badge variant="outline">
                                {`${g.member_count} anggota`}
                              </Badge>
                            </View>
                            <View className="flex-row items-center justify-between">
                              <Text className="text-xs text-muted-foreground">
                                Saldo grup
                              </Text>
                              <Text className="text-xs font-semibold text-foreground">
                                {formatMoney(
                                  g.summary.total_balance,
                                  g.summary.currency,
                                )}
                              </Text>
                            </View>
                            <View className="flex-row items-center justify-between">
                              <Text className="text-[11px] text-emerald-600 dark:text-emerald-400">
                                +
                                {formatMoney(
                                  g.summary.total_income,
                                  g.summary.currency,
                                )}
                              </Text>
                              <Text className="text-[11px] text-red-600 dark:text-red-400">
                                -
                                {formatMoney(
                                  g.summary.total_expense,
                                  g.summary.currency,
                                )}
                              </Text>
                            </View>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                )}

                {activeGroupReport && (
                  <View className="gap-4">
                    <View className="flex-row flex-wrap items-center gap-2 rounded-xl border border-border bg-card px-4 py-3">
                      <Text className="text-sm font-semibold text-foreground">
                        {activeGroupReport.group_name}
                      </Text>
                      {activeGroupReport.group_type ? (
                        <Badge variant="outline">
                          {activeGroupReport.group_type}
                        </Badge>
                      ) : null}
                      <Badge variant="secondary">
                        {activeGroupReport.role}
                      </Badge>
                      <Text className="ml-auto text-xs text-muted-foreground">
                        {activeGroupReport.member_count} anggota
                      </Text>
                    </View>

                    <ReportBreakdownSection
                      report={activeGroupReport}
                      periodLabel={reportData.period.label}
                      isGroupReport
                      groupId={activeGroupReport.group_id}
                      isRefreshing={isRefreshing}
                    />
                  </View>
                )}
              </View>
            )}
          </>
        ) : null}
      </ScrollView>

      <TransactionDateFilterDialog
        open={showDateModal}
        onClose={() => setShowDateModal(false)}
        startDate={draftStart}
        endDate={draftEnd}
        onStartDateChange={setDraftStart}
        onEndDateChange={setDraftEnd}
        onApply={handleApplyCustom}
        onReset={handleResetCustom}
        isRangeInvalid={isDateRangeInvalid}
        isRefreshing={isRefreshing}
      />
    </View>
  );
}
