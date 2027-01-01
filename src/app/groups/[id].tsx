import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import {
  Calendar,
  CreditCard,
  Pencil,
  Plus,
  Search,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react-native";
import { TopNavbar } from "@/components/layout/TopNavbar";
import { TitleCard } from "@/components/dashboard/TitleCard";
import {
  CategoryExpenseChart,
  summarizeExpenseCategoriesFromTransactions,
  toCategoryExpenseChartData,
} from "@/components/charts/CategoryExpenseChart";
import { TransactionMobileList } from "@/components/transactions/TransactionMobileList";
import { TransactionDateFilterDialog } from "@/components/transactions/TransactionDateFilterDialog";
import { TransactionSheet } from "@/components/transactions/TransactionSheet";
import { TransferFormModal } from "@/components/transactions/TransferFormModal";
import { AddAccountModal } from "@/components/accounts/AddAccountModal";
import { AddGroupModal } from "@/components/groups/AddGroupModal";
import { AddMemberModal } from "@/components/groups/AddMemberModal";
import { MemberList } from "@/components/groups/MemberList";
import {
  FloatingActionMenu,
  getTransactionFloatingOptions,
  type FloatingActionMenuOption,
} from "@/components/ui/FloatingActionMenu";
import { CompactPagination } from "@/components/ui/CompactPagination";
import { DialogDelete } from "@/components/ui/DialogDelete";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAuth } from "@/providers/AuthProvider";
import { usePreferences } from "@/providers/PreferencesProvider";
import { useToast } from "@/providers/ToastProvider";
import { useUserAccounts } from "@/hooks/useAccountsQuery";
import {
  useDeleteTransaction,
  useGroupTransactions,
} from "@/hooks/useTransactionsQuery";
import {
  useDeleteGroup,
  useGroupDetail,
  useGroupInvitations,
  useInviteMember,
  useRemoveGroupMember,
  useRevokeInvitation,
  useUpdateGroup,
} from "@/hooks/useGroupsQuery";
import { accountTypeStyles, formatMoney } from "@/lib/accountHelpers";
import { getErrorMessage } from "@/lib/api";
import type { GroupMember } from "@/types/group";
import type { Transaction, TransactionType } from "@/types/transaction";

const PAGE_SIZE = 5;

type ConfirmState =
  | { kind: "deleteTransaction"; tx: Transaction }
  | { kind: "deleteGroup" }
  | { kind: "leaveGroup" }
  | { kind: "removeMember"; member: GroupMember }
  | null;

export default function GroupDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const groupId = typeof id === "string" ? id : "";
  const { user } = useAuth();
  const { isDark } = usePreferences();
  const { toastError, toastSuccess } = useToast();

  // Filters & Pagination
  const [filterType, setFilterType] = useState<"all" | TransactionType>("all");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [dateRange, setDateRange] = useState<{ start?: string; end?: string }>(
    {},
  );
  const [page, setPage] = useState(1);

  const [showDateModal, setShowDateModal] = useState(false);
  const [draftStart, setDraftStart] = useState("");
  const [draftEnd, setDraftEnd] = useState("");

  // Local modals
  const [fabOpen, setFabOpen] = useState(false);
  const [addTxType, setAddTxType] = useState<TransactionType | null>(null);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [showTransfer, setShowTransfer] = useState(false);
  const [showAddAccount, setShowAddAccount] = useState(false);
  const [showEditGroup, setShowEditGroup] = useState(false);
  const [showAddMember, setShowAddMember] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmState>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Queries
  const groupQuery = useGroupDetail(groupId);
  const accountsQuery = useUserAccounts(user?.data?.id);
  const txQuery = useGroupTransactions(groupId, {
    startDate: dateRange.start,
    endDate: dateRange.end,
    type: filterType,
    q: debouncedSearch,
    page,
    limit: PAGE_SIZE,
  });

  const group = groupQuery.data;
  const members = useMemo(
    () => (group?.members ?? []).filter((m) => m.is_active),
    [group?.members],
  );
  const myRole = useMemo(
    () => members.find((m) => m.user_id === user?.data?.id)?.role,
    [members, user?.data?.id],
  );
  const isAdmin = myRole === "owner" || myRole === "admin";
  const isOwner = myRole === "owner";

  const invitationsQuery = useGroupInvitations(groupId, isAdmin);

  // Mutations
  const updateGroup = useUpdateGroup();
  const deleteGroup = useDeleteGroup();
  const inviteMember = useInviteMember();
  const revokeInvitation = useRevokeInvitation();
  const removeMember = useRemoveGroupMember();
  const deleteTx = useDeleteTransaction();

  const isMutating =
    updateGroup.isPending ||
    deleteGroup.isPending ||
    inviteMember.isPending ||
    revokeInvitation.isPending ||
    removeMember.isPending ||
    deleteTx.isPending;

  const groupAccounts = useMemo(
    () =>
      (accountsQuery.data?.data ?? []).filter(
        (acc) => acc.scope === "group" && acc.group_id === groupId,
      ),
    [accountsQuery.data?.data, groupId],
  );

  const memberNameByUserId = useMemo(() => {
    const map: Record<string, string> = {};
    for (const m of members) {
      map[m.user_id] = m.user_name || m.user_email || "Anggota";
    }
    return map;
  }, [members]);

  const totalGroupBalance = useMemo(
    () =>
      groupAccounts.reduce((sum, acc) => sum + (Number(acc.balance) || 0), 0),
    [groupAccounts],
  );
  const primaryCurrency = groupAccounts[0]?.currency || "IDR";
  const transactions = useMemo(
    () => txQuery.data?.data ?? [],
    [txQuery.data?.data],
  );
  const txSummary = txQuery.data?.summary;

  const derivedSummary = useMemo(() => {
    if (txSummary) return txSummary;
    return transactions.reduce(
      (acc, t) => {
        const amt = Math.abs(t.total_amount ?? 0);
        if (t.type === "income") acc.totalIncome += amt;
        if (t.type === "expense") acc.totalExpense += amt;
        acc.totalCount += 1;
        return acc;
      },
      { totalCount: 0, totalIncome: 0, totalExpense: 0 },
    );
  }, [transactions, txSummary]);

  const categoryExpenses = useMemo(() => {
    const points =
      txSummary?.expense_by_category ??
      summarizeExpenseCategoriesFromTransactions(transactions);
    return toCategoryExpenseChartData(points);
  }, [transactions, txSummary?.expense_by_category]);

  const fabOptions = useMemo<FloatingActionMenuOption[]>(() => {
    const groupOpts: FloatingActionMenuOption[] = [];
    if (isOwner) {
      groupOpts.push({
        id: "delete-group",
        label: "Hapus Grup",
        icon: Trash2,
        badgeClass: "bg-red-500/15",
        iconColorLight: "#dc2626",
        iconColorDark: "#f87171",
        labelClass: "text-red-600 dark:text-red-400",
        onSelect: () => setConfirmDialog({ kind: "deleteGroup" }),
      });
    }
    if (isAdmin) {
      groupOpts.push({
        id: "edit-group",
        label: "Edit Grup",
        icon: Pencil,
        badgeClass: "bg-amber-500/15",
        iconColorLight: "#d97706",
        iconColorDark: "#fbbf24",
        onSelect: () => setShowEditGroup(true),
      });
    }
    groupOpts.push({
      id: "add-account",
      label: "Tambah Rekening",
      icon: CreditCard,
      badgeClass: "bg-teal-500/15",
      iconColorLight: "#0d9488",
      iconColorDark: "#2dd4bf",
      onSelect: () => setShowAddAccount(true),
    });

    return [
      ...groupOpts,
      ...getTransactionFloatingOptions({
        onTransfer: () => setShowTransfer(true),
        onIncome: () => setAddTxType("income"),
        onExpense: () => setAddTxType("expense"),
      }),
    ];
  }, [isAdmin, isOwner]);

  const handleConfirmAction = async () => {
    if (!confirmDialog || isMutating) return;
    try {
      if (confirmDialog.kind === "deleteTransaction") {
        await deleteTx.mutateAsync(confirmDialog.tx.id);
        setConfirmDialog(null);
        toastSuccess("Transaksi berhasil dihapus");
        return;
      }
      if (confirmDialog.kind === "deleteGroup") {
        await deleteGroup.mutateAsync(groupId);
        setConfirmDialog(null);
        toastSuccess("Grup berhasil dihapus");
        router.replace("/(tabs)/groups");
        return;
      }
      if (confirmDialog.kind === "leaveGroup" && user?.data?.id) {
        await removeMember.mutateAsync({
          groupId,
          memberUserId: user.data.id,
        });
        setConfirmDialog(null);
        toastSuccess("Anda telah keluar dari grup");
        router.replace("/(tabs)/groups");
        return;
      }
      if (confirmDialog.kind === "removeMember") {
        await removeMember.mutateAsync({
          groupId,
          memberUserId: confirmDialog.member.user_id,
        });
        setConfirmDialog(null);
        toastSuccess("Anggota berhasil dikeluarkan");
      }
    } catch (e) {
      toastError(getErrorMessage(e, "Gagal memproses tindakan."));
    }
  };

  const confirmCopy = useMemo(() => {
    if (!confirmDialog) return { title: "", desc: "", label: "Hapus" };
    switch (confirmDialog.kind) {
      case "deleteTransaction":
        if (confirmDialog.tx.is_transfer) {
          return {
            title: "Hapus Transaksi Transfer",
            desc: "Apakah Anda yakin ingin menghapus transaksi transfer ini? Kedua sisi transaksi (Transfer Out dan Transfer In) akan ikut terhapus.",
            label: "Hapus",
          };
        }
        return {
          title: "Hapus Transaksi",
          desc: "Apakah Anda yakin ingin menghapus transaksi grup ini? Saldo rekening akan otomatis disesuaikan.",
          label: "Hapus",
        };
      case "deleteGroup":
        return {
          title: "Hapus Grup",
          desc: "Semua data anggota, rekening grup, dan transaksi dalam grup ini akan terhapus permanen.",
          label: "Hapus Grup",
        };
      case "leaveGroup":
        return {
          title: "Keluar dari Grup",
          desc: "Anda tidak akan lagi memiliki akses ke transaksi dan rekening grup ini setelah keluar.",
          label: "Keluar",
        };
      case "removeMember": {
        const nm =
          confirmDialog.member.user_name ||
          confirmDialog.member.user_email ||
          "anggota ini";
        return {
          title: "Keluarkan Anggota",
          desc: `Apakah Anda yakin ingin mengeluarkan ${nm} dari grup?`,
          label: "Keluarkan",
        };
      }
    }
  }, [confirmDialog]);

  const handleRefresh = () => {
    void groupQuery.refetch();
    void accountsQuery.refetch();
    void txQuery.refetch();
    if (isAdmin) void invitationsQuery.refetch();
  };

  const emeraldColor = isDark ? "#34d399" : "#059669";
  const redColor = isDark ? "#f87171" : "#dc2626";
  const mutedColor = isDark ? "#a1a1aa" : "#71717a";
  const fgColor = isDark ? "#fafafa" : "#18181b";

  return (
    <View className="flex-1 bg-background">
      <TopNavbar
        showBack
        title={group?.name ?? "Detail Grup"}
        isLoadingTitle={groupQuery.isLoading && !group}
        subtitleNode={
          group ? (
            <View className="flex-row flex-wrap items-center gap-1.5">
              {group.type ? <Badge variant="outline">{group.type}</Badge> : null}
              {myRole ? (
                <Badge variant="secondary">
                  {myRole.charAt(0).toUpperCase() + myRole.slice(1)}
                </Badge>
              ) : null}
            </View>
          ) : undefined
        }
      />

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="gap-4 p-4 pb-24"
        refreshControl={
          <RefreshControl
            refreshing={groupQuery.isRefetching}
            onRefresh={handleRefresh}
            tintColor="#059669"
          />
        }
      >
        {groupQuery.isLoading && !group ? (
          <View className="gap-4">
            <Skeleton className="h-28 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-44 w-full rounded-xl" />
          </View>
        ) : groupQuery.isError || !group ? (
          <View className="rounded-xl border border-red-200 bg-red-50 p-5 dark:border-red-500/30 dark:bg-red-500/10">
            <Text className="text-sm text-red-700 dark:text-red-300">
              {groupQuery.error
                ? getErrorMessage(groupQuery.error)
                : "Grup tidak ditemukan"}
            </Text>
            <Button
              variant="outline"
              size="sm"
              label="Coba lagi"
              onPress={handleRefresh}
              className="mt-3 self-start"
            />
          </View>
        ) : (
          <>
            {/* Summary Cards */}
            <View className="gap-4">
              <TitleCard
                title="Saldo Rekening Grup"
                total={totalGroupBalance}
                icon={
                  <Wallet size={20} color="#ffffff" style={{ opacity: 0.8 }} />
                }
                variant="primary"
                currency={primaryCurrency}
                subtitle={`${groupAccounts.length} rekening bersama`}
              />
              <TitleCard
                title="Pemasukan Grup"
                total={derivedSummary.totalIncome}
                icon={<TrendingUp size={20} color={emeraldColor} />}
                variant="income"
                currency={primaryCurrency}
                subtitle="Periode terpilih"
              />
              <TitleCard
                title="Pengeluaran Grup"
                total={derivedSummary.totalExpense}
                icon={<TrendingDown size={20} color={redColor} />}
                variant="expense"
                currency={primaryCurrency}
                subtitle="Periode terpilih"
              />
            </View>

            {/* Group Shared Accounts */}
            <View className="rounded-xl border border-border bg-card p-4 shadow-sm">
              <View className="mb-3 flex-row items-center justify-between gap-2">
                <View className="flex-row items-center gap-2">
                  <CreditCard size={16} color="#059669" />
                  <Text className="text-base font-medium text-foreground">
                    Rekening Grup
                  </Text>
                </View>
              </View>

              {groupAccounts.length === 0 ? (
                <View
                  key="empty-group-accounts"
                  className="rounded-lg border border-dashed border-border p-4"
                >
                  <Text className="text-sm text-muted-foreground">
                    Belum ada rekening grup. Tambahkan minimal 1 rekening grup
                    agar anggota dapat mencatat transaksi grup.
                  </Text>
                </View>
              ) : (
                <View key="list-group-accounts" className="gap-2.5">
                  {groupAccounts.map((acc) => {
                    const style =
                      accountTypeStyles[acc.type] ?? accountTypeStyles.bank;
                    const Icon = style.icon;
                    return (
                      <View
                        key={acc.id}
                        className="flex-row items-center justify-between gap-3 rounded-lg border border-border/80 p-3"
                      >
                        <View className="min-w-0 flex-1 flex-row items-center gap-2.5">
                          <View className={`${style.bgClass} rounded-lg p-2`}>
                            <Icon size={16} color="#ffffff" />
                          </View>
                          <View className="min-w-0 flex-1">
                            <Text
                              numberOfLines={1}
                              className="text-sm font-medium text-foreground"
                            >
                              {acc.name}
                            </Text>
                            <Text className="text-xs uppercase text-muted-foreground">
                              {acc.type}
                            </Text>
                          </View>
                        </View>
                        <Text className="text-sm font-semibold text-foreground">
                          {formatMoney(acc.balance ?? 0, acc.currency || "IDR")}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>

            {/* Expense Pie Chart */}
            <CategoryExpenseChart
              data={categoryExpenses}
              title="Pengeluaran Grup per Kategori"
              currency={primaryCurrency}
              emptyTitle="Belum ada pengeluaran pada periode ini"
              isLoading={txQuery.isFetching && !txSummary}
            />

            {/* Group Transactions Card */}
            <View className="gap-3.5 rounded-xl border border-border bg-card p-4 shadow-sm">
              <Text className="text-base font-semibold text-foreground">
                Transaksi Grup
              </Text>

              <View className="flex-row gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onPress={() => {
                    setDraftStart(dateRange.start ?? "");
                    setDraftEnd(dateRange.end ?? "");
                    setShowDateModal(true);
                  }}
                  className="flex-1"
                >
                  <Calendar size={14} color={fgColor} />
                  <Text className="text-xs font-medium text-foreground">
                    Tanggal
                  </Text>
                </Button>
                <Button
                  size="sm"
                  onPress={() => setAddTxType("expense")}
                  className="flex-1"
                >
                  <Plus size={14} color="#ffffff" />
                  <Text className="text-xs font-medium text-white">
                    Transaksi
                  </Text>
                </Button>
              </View>

              <View className="relative justify-center">
                <View className="absolute left-3 z-10">
                  <Search size={15} color={mutedColor} />
                </View>
                <Input
                  value={searchInput}
                  onChangeText={setSearchInput}
                  placeholder="Cari transaksi grup..."
                  className="h-9 pl-9 pr-8 text-xs"
                />
                {txQuery.isFetching && !txQuery.isLoading ? (
                  <View className="absolute right-2.5 z-10">
                    <ActivityIndicator size="small" color={mutedColor} />
                  </View>
                ) : searchInput ? (
                  <Pressable
                    hitSlop={8}
                    onPress={() => {
                      setSearchInput("");
                      setDebouncedSearch("");
                    }}
                    className="absolute right-2.5 z-10"
                  >
                    <X size={14} color={mutedColor} />
                  </Pressable>
                ) : null}
              </View>

              <View className="flex-row gap-1 rounded-lg bg-muted/60 p-1">
                {(["all", "income", "expense"] as const).map((t) => (
                  <Pressable
                    key={t}
                    onPress={() => {
                      setFilterType(t);
                      setPage(1);
                    }}
                    className={`flex-1 items-center rounded-md py-1.5 ${
                      filterType === t ? "bg-emerald-600" : ""
                    }`}
                  >
                    <Text
                      className={`text-xs font-medium ${
                        filterType === t
                          ? "text-white"
                          : "text-muted-foreground"
                      }`}
                    >
                      {t === "all"
                        ? "Semua"
                        : t === "income"
                          ? "Pemasukan"
                          : "Pengeluaran"}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <TransactionMobileList
                transactions={transactions}
                memberNameByUserId={memberNameByUserId}
                isLoading={txQuery.isLoading}
                isActionDisabled={isMutating}
                hasActiveFilter={
                  Boolean(debouncedSearch) ||
                  filterType !== "all" ||
                  Boolean(dateRange.start || dateRange.end)
                }
                onResetFilters={() => {
                  setSearchInput("");
                  setDebouncedSearch("");
                  setFilterType("all");
                  setDateRange({});
                  setPage(1);
                }}
                onEdit={(tx) => setEditingTx(tx)}
                onDelete={(tx) =>
                  setConfirmDialog({ kind: "deleteTransaction", tx })
                }
              />

              {!txQuery.isLoading && (
                <CompactPagination
                  pagination={txQuery.data?.pagination}
                  itemLabel="transaksi"
                  isDisabled={txQuery.isFetching}
                  onPageChange={setPage}
                />
              )}
            </View>

            {/* Members */}
            <MemberList
              members={members}
              currentUserId={user?.data?.id}
              myRole={myRole}
              pendingInvitations={invitationsQuery.data ?? []}
              onOpenInvite={() => setShowAddMember(true)}
              onRemoveMember={(member) =>
                setConfirmDialog({ kind: "removeMember", member })
              }
              onRevokeInvitation={async (invId) => {
                try {
                  await revokeInvitation.mutateAsync(invId);
                  toastSuccess("Undangan berhasil dibatalkan");
                } catch (e) {
                  toastError(getErrorMessage(e, "Gagal membatalkan undangan."));
                }
              }}
              onLeaveGroup={
                !isOwner
                  ? () => setConfirmDialog({ kind: "leaveGroup" })
                  : undefined
              }
              isMutating={isMutating}
            />
          </>
        )}
      </ScrollView>

      {group && (
        <FloatingActionMenu
          options={fabOptions}
          open={fabOpen}
          onOpenChange={setFabOpen}
          disabled={isMutating}
          bottomOffset={24}
        />
      )}

      {/* Group Detail Modals */}
      <TransactionSheet
        open={Boolean(addTxType)}
        mode="create"
        defaultType={addTxType ?? "expense"}
        scope="group"
        groupId={groupId}
        isGroupAdmin={isAdmin}
        onClose={() => setAddTxType(null)}
      />

      <TransactionSheet
        open={Boolean(editingTx)}
        mode="edit"
        transaction={editingTx}
        isGroupAdmin={isAdmin}
        onClose={() => setEditingTx(null)}
      />

      <TransferFormModal
        open={showTransfer}
        defaultFromAccountId={groupAccounts[0]?.id}
        onClose={() => setShowTransfer(false)}
      />

      <AddAccountModal
        open={showAddAccount}
        scope="group"
        groupId={groupId}
        onClose={() => setShowAddAccount(false)}
      />

      {group && (
        <AddGroupModal
          open={showEditGroup}
          mode="edit"
          initialData={{
            name: group.name,
            type: group.type,
            period_start_day: group.period_start_day ?? 1,
          }}
          onClose={() => setShowEditGroup(false)}
          isLoading={updateGroup.isPending}
          onSubmit={async (payload) => {
            try {
              const prevStartDay = group.period_start_day ?? 1;
              await updateGroup.mutateAsync({ id: groupId, payload });
              toastSuccess("Grup berhasil diperbarui");
              setShowEditGroup(false);
              if (
                payload.period_start_day &&
                payload.period_start_day !== prevStartDay
              ) {
                setDateRange({});
                setPage(1);
              }
              return true;
            } catch (e) {
              toastError(getErrorMessage(e, "Gagal memperbarui grup."));
              return false;
            }
          }}
        />
      )}

      <AddMemberModal
        open={showAddMember}
        onClose={() => setShowAddMember(false)}
        isLoading={inviteMember.isPending}
        onSubmit={async ({ invitee_email, role }) => {
          try {
            const res = await inviteMember.mutateAsync({
              group_id: groupId,
              invitee_email,
              role,
            });
            toastSuccess(
              res.email_sent
                ? "Undangan berhasil dibuat & dikirim ke email"
                : "Undangan berhasil dibuat",
            );
            return res.data
              ? { invitation: res.data, emailSent: res.email_sent }
              : null;
          } catch (e) {
            toastError(getErrorMessage(e, "Gagal mengirim undangan."));
            return null;
          }
        }}
      />

      <TransactionDateFilterDialog
        open={showDateModal}
        onClose={() => setShowDateModal(false)}
        startDate={draftStart}
        endDate={draftEnd}
        onStartDateChange={setDraftStart}
        onEndDateChange={setDraftEnd}
        onApply={() => {
          setDateRange({
            start: draftStart || undefined,
            end: draftEnd || undefined,
          });
          setPage(1);
          setShowDateModal(false);
        }}
        onReset={() => {
          setDraftStart("");
          setDraftEnd("");
          setDateRange({});
          setPage(1);
          setShowDateModal(false);
        }}
        isRangeInvalid={
          draftStart.length > 0 && draftEnd.length > 0 && draftEnd < draftStart
        }
        isRefreshing={txQuery.isFetching}
      />

      <DialogDelete
        open={confirmDialog !== null}
        title={confirmCopy.title}
        description={confirmCopy.desc}
        confirmLabel={confirmCopy.label}
        onClose={() => {
          if (!isMutating) setConfirmDialog(null);
        }}
        onDelete={() => void handleConfirmAction()}
        isLoading={isMutating}
      />
    </View>
  );
}
