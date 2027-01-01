import { useEffect, useState } from "react";
import { RefreshControl, ScrollView, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { TopNavbar } from "@/components/layout/TopNavbar";
import { FilterCard } from "@/components/transactions/FilterCard";
import { TransactionMobileList } from "@/components/transactions/TransactionMobileList";
import { TransactionDateFilterDialog } from "@/components/transactions/TransactionDateFilterDialog";
import { CompactPagination } from "@/components/ui/CompactPagination";
import { DialogDelete } from "@/components/ui/DialogDelete";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/providers/AuthProvider";
import { useModal } from "@/providers/ModalProvider";
import { useToast } from "@/providers/ToastProvider";
import {
  useDeleteTransaction,
  useUserTransactions,
} from "@/hooks/useTransactionsQuery";
import { getErrorMessage } from "@/lib/api";
import type { Scope } from "@/types/account";
import type { Transaction, TransactionType } from "@/types/transaction";

const PAGE_SIZE = 10;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function validDate(v?: string): string | undefined {
  if (!v || !DATE_RE.test(v)) return undefined;
  return Number.isNaN(new Date(`${v}T00:00:00Z`).getTime()) ? undefined : v;
}

export default function TransactionsScreen() {
  const params = useLocalSearchParams<{
    q?: string;
    type?: string;
    scope?: string;
    start_date?: string;
    end_date?: string;
  }>();

  const { user } = useAuth();
  const { openModal } = useModal();
  const { toastError, toastSuccess } = useToast();

  const paramKey = `${params.q ?? ""}|${params.type ?? ""}|${params.scope ?? ""}|${params.start_date ?? ""}|${params.end_date ?? ""}`;
  const [appliedParamKey, setAppliedParamKey] = useState(paramKey);

  const initialType: "all" | TransactionType =
    params.type === "income" || params.type === "expense" ? params.type : "all";
  const initialScope: "all" | Scope =
    params.scope === "personal" || params.scope === "group"
      ? params.scope
      : "all";
  const initialSearch = (params.q ?? "").trim();
  const initialStart = validDate(params.start_date);
  const initialEnd = validDate(params.end_date);

  const [filterType, setFilterType] = useState<"all" | TransactionType>(
    initialType,
  );
  const [filterScope, setFilterScope] = useState<"all" | Scope>(initialScope);
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [dateRange, setDateRange] = useState<{ start?: string; end?: string }>(
    () => ({
      ...(initialStart ? { start: initialStart } : {}),
      ...(initialEnd ? { end: initialEnd } : {}),
    }),
  );
  const [page, setPage] = useState(1);

  // Sync incoming search params (e.g. from Nata AI quick links)
  if (paramKey !== appliedParamKey) {
    setAppliedParamKey(paramKey);
    const hasIncomingParams =
      Boolean(params.q) ||
      Boolean(params.type) ||
      Boolean(params.scope) ||
      Boolean(params.start_date) ||
      Boolean(params.end_date);
    if (hasIncomingParams) {
      setFilterType(initialType);
      setFilterScope(initialScope);
      setSearchInput(initialSearch);
      setDebouncedSearch(initialSearch);
      setDateRange({
        ...(initialStart ? { start: initialStart } : {}),
        ...(initialEnd ? { end: initialEnd } : {}),
      });
      setPage(1);
    }
  }

  // Filter dialog draft state
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [draftStart, setDraftStart] = useState("");
  const [draftEnd, setDraftEnd] = useState("");
  const [draftScope, setDraftScope] = useState<"all" | Scope>("all");

  // Delete dialog
  const [deletingTx, setDeletingTx] = useState<Transaction | null>(null);
  const deleteMutation = useDeleteTransaction();

  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = searchInput.trim();
      setDebouncedSearch((prev) => {
        if (prev !== trimmed) {
          setPage(1);
          return trimmed;
        }
        return prev;
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const txQuery = useUserTransactions(user?.data?.id, {
    startDate: dateRange.start,
    endDate: dateRange.end,
    type: filterType,
    scope: filterScope,
    q: debouncedSearch,
    page,
    limit: PAGE_SIZE,
  });

  const transactions = txQuery.data?.data ?? [];
  const pagination = txQuery.data?.pagination ?? {
    page,
    limit: PAGE_SIZE,
    total_items: transactions.length,
    total_pages: transactions.length > 0 ? 1 : 0,
  };

  // Auto-clamp page if deletions leave current page beyond total_pages
  const clampedPage =
    pagination.total_pages > 0 && page > pagination.total_pages
      ? pagination.total_pages
      : page;
  if (clampedPage !== page && !txQuery.isFetching) {
    setPage(clampedPage);
  }

  const isDateRangeInvalid =
    draftStart.length > 0 && draftEnd.length > 0 && draftEnd < draftStart;

  const hasActiveModalFilter =
    filterScope !== "all" || Boolean(dateRange.start || dateRange.end);
  const hasActiveFilter =
    debouncedSearch.length > 0 || filterType !== "all" || hasActiveModalFilter;

  const openFilterModal = () => {
    setDraftStart(dateRange.start ?? "");
    setDraftEnd(dateRange.end ?? "");
    setDraftScope(filterScope);
    setShowFilterModal(true);
  };

  const handleApplyFilter = () => {
    setDateRange({
      start: draftStart || undefined,
      end: draftEnd || undefined,
    });
    setFilterScope(draftScope);
    setPage(1);
    setShowFilterModal(false);
  };

  const handleResetDateFilter = () => {
    setDraftStart("");
    setDraftEnd("");
    setDraftScope("all");
    setDateRange({});
    setFilterScope("all");
    setPage(1);
    setShowFilterModal(false);
  };

  const handleResetAllFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setFilterType("all");
    setFilterScope("all");
    setDateRange({});
    setPage(1);
  };

  const handleConfirmDelete = async () => {
    if (!deletingTx || deleteMutation.isPending) return;
    try {
      await deleteMutation.mutateAsync(deletingTx.id);
      setDeletingTx(null);
      toastSuccess("Transaksi berhasil dihapus");
    } catch (e) {
      toastError(getErrorMessage(e, "Gagal menghapus transaksi."));
    }
  };

  const isRefreshing = txQuery.isFetching && !txQuery.isLoading;

  return (
    <View className="flex-1 bg-background">
      <TopNavbar
        title="Transaksi"
        description="Kelola dan pantau semua transaksi keuanganmu"
      />

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="gap-4 p-4 pb-24"
        refreshControl={
          <RefreshControl
            refreshing={txQuery.isRefetching}
            onRefresh={() => void txQuery.refetch()}
            tintColor="#059669"
          />
        }
      >
        <FilterCard
          filterType={filterType}
          onChangeFilter={(next) => {
            setFilterType(next);
            setPage(1);
          }}
          searchQuery={searchInput}
          onChangeSearch={setSearchInput}
          onSubmitSearch={() => {
            setDebouncedSearch(searchInput.trim());
            setPage(1);
          }}
          onClearSearch={() => {
            setSearchInput("");
            setDebouncedSearch("");
            setPage(1);
          }}
          onOpenAdvancedFilter={openFilterModal}
          hasActiveModalFilter={hasActiveModalFilter}
          periodLabel={txQuery.data?.period?.label}
          isDisabled={txQuery.isLoading || isRefreshing}
          isSearchDisabled={txQuery.isLoading}
          isRefreshing={isRefreshing}
        />

        {txQuery.isError && !txQuery.isLoading && (
          <View className="rounded-lg border border-red-200 bg-red-50 p-3 dark:border-red-900 dark:bg-red-950/30">
            <Text className="text-sm text-red-600 dark:text-red-400">
              Gagal memuat transaksi
            </Text>
            <Button
              variant="outline"
              size="sm"
              label="Coba lagi"
              onPress={() => void txQuery.refetch()}
              className="mt-2 self-start"
            />
          </View>
        )}

        <View className="rounded-xl border border-border bg-card p-3.5 shadow-sm">
          <TransactionMobileList
            transactions={transactions}
            isLoading={txQuery.isLoading}
            isActionDisabled={deleteMutation.isPending}
            hasActiveFilter={hasActiveFilter}
            onResetFilters={handleResetAllFilters}
            onAddTransaction={() =>
              openModal("transaction", { type: "expense", scope: "personal" })
            }
            onEdit={(tx) => openModal("editTransaction", { transaction: tx })}
            onDelete={(tx) => setDeletingTx(tx)}
          />

          {!txQuery.isLoading && (
            <CompactPagination
              pagination={pagination}
              itemLabel="transaksi"
              isDisabled={txQuery.isFetching}
              onPageChange={setPage}
              className="mt-3"
            />
          )}
        </View>
      </ScrollView>

      <TransactionDateFilterDialog
        open={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        startDate={draftStart}
        endDate={draftEnd}
        onStartDateChange={setDraftStart}
        onEndDateChange={setDraftEnd}
        scope={draftScope}
        onScopeChange={setDraftScope}
        onApply={handleApplyFilter}
        onReset={handleResetDateFilter}
        isRangeInvalid={isDateRangeInvalid}
        isRefreshing={txQuery.isFetching}
        periodStartDay={user?.userProfile?.periodStartDay ?? 1}
      />

      <DialogDelete
        open={Boolean(deletingTx)}
        title={
          deletingTx?.is_transfer
            ? "Hapus Transaksi Transfer"
            : "Hapus Transaksi"
        }
        description={
          deletingTx?.is_transfer
            ? "Apakah Anda yakin ingin menghapus transaksi transfer ini? Kedua sisi transaksi (Transfer Out dan Transfer In) akan ikut terhapus."
            : "Apakah Anda yakin ingin menghapus transaksi ini? Tindakan ini tidak dapat dibatalkan."
        }
        onClose={() => {
          if (!deleteMutation.isPending) setDeletingTx(null);
        }}
        onDelete={() => void handleConfirmDelete()}
        isLoading={deleteMutation.isPending}
      />
    </View>
  );
}
