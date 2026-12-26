import { useState } from "react";
import { RefreshControl, ScrollView, Text, View } from "react-native";
import { CreditCard, Eye, EyeOff, Plus } from "lucide-react-native";
import { TopNavbar } from "@/components/layout/TopNavbar";
import { AccountSummary } from "@/components/accounts/AccountSummary";
import { AccountCard } from "@/components/accounts/AccountCard";
import { AccountStats } from "@/components/accounts/AccountStats";
import { EditAccountSheet } from "@/components/accounts/EditAccountSheet";
import { DialogDelete } from "@/components/ui/DialogDelete";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAuth } from "@/providers/AuthProvider";
import { usePreferences } from "@/providers/PreferencesProvider";
import { useModal } from "@/providers/ModalProvider";
import { useToast } from "@/providers/ToastProvider";
import {
  useDeleteAccount,
  useUserAccounts,
} from "@/hooks/useAccountsQuery";
import { getErrorMessage } from "@/lib/api";
import type { Account } from "@/types/account";

export default function AccountsScreen() {
  const { user } = useAuth();
  const { prefs, toggleBalanceVisibility, isDark } = usePreferences();
  const { openModal } = useModal();
  const { toastError, toastSuccess } = useToast();

  const accountsQuery = useUserAccounts(user?.data?.id);
  const deleteAccount = useDeleteAccount();

  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(
    null,
  );
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [deletingAccount, setDeletingAccount] = useState<Account | null>(null);

  const accounts = accountsQuery.data?.data ?? [];
  const summaries = accountsQuery.data?.summary ?? [];
  const showBalances = prefs.showBalance;

  const handleConfirmDelete = async () => {
    if (!deletingAccount || deleteAccount.isPending) return;
    try {
      await deleteAccount.mutateAsync(deletingAccount.id);
      if (selectedAccountId === deletingAccount.id) setSelectedAccountId(null);
      setDeletingAccount(null);
      toastSuccess("Akun berhasil dihapus");
    } catch (e) {
      toastError(getErrorMessage(e, "Gagal menghapus rekening."));
    }
  };

  return (
    <View className="flex-1 bg-background">
      <TopNavbar
        title="Rekening"
        description="Atur dan kelola semua rekening yang kamu miliki"
        rightAction={{
          id: "hide-balance",
          label: showBalances ? "Sembunyikan Saldo" : "Tampilkan Saldo",
          icon: showBalances ? EyeOff : Eye,
          onPress: toggleBalanceVisibility,
          variant: "outline",
        }}
      />

      <ScrollView
        contentContainerClassName="gap-5 p-4 pb-24"
        refreshControl={
          <RefreshControl
            refreshing={accountsQuery.isRefetching}
            onRefresh={() => void accountsQuery.refetch()}
            tintColor="#059669"
          />
        }
      >
        {accountsQuery.isLoading ? (
          <View className="gap-4">
            <Skeleton className="h-56 w-full rounded-2xl" />
            <Skeleton className="h-44 w-full rounded-xl" />
            <Skeleton className="h-44 w-full rounded-xl" />
          </View>
        ) : (
          <>
            <AccountSummary summaries={summaries} showBalances={showBalances} />

            {accountsQuery.isError && (
              <View className="rounded-lg border border-red-200 bg-red-50 p-3 dark:border-red-900 dark:bg-red-950/30">
                <Text className="text-sm text-red-600 dark:text-red-400">
                  Gagal memuat daftar akun
                </Text>
                <Button
                  variant="outline"
                  size="sm"
                  label="Coba lagi"
                  onPress={() => void accountsQuery.refetch()}
                  className="mt-2 self-start"
                />
              </View>
            )}

            {accounts.length === 0 ? (
              <View
                key="empty-accounts"
                className="items-center justify-center rounded-xl border border-dashed border-border bg-card py-12 px-5"
              >
                <View className="mb-3 rounded-full bg-emerald-500/10 p-4">
                  <CreditCard
                    size={28}
                    color={isDark ? "#34d399" : "#059669"}
                  />
                </View>
                <Text className="text-base font-semibold text-foreground">
                  Belum ada akun
                </Text>
                <Text className="mt-1 text-center text-sm text-muted-foreground">
                  Kamu belum punya akun. Mulai buat akun dengan tekan tombol di
                  bawah.
                </Text>
                <Button
                  onPress={() => openModal("account", { scope: "personal" })}
                  className="mt-4"
                >
                  <Plus size={16} color="#ffffff" />
                  <Text className="text-sm font-medium text-white">
                    Tambah Akun
                  </Text>
                </Button>
              </View>
            ) : (
              <View key="list-accounts" className="gap-4">
                {accounts.map((acc) => (
                  <AccountCard
                    key={acc.id}
                    account={acc}
                    isSelected={selectedAccountId === acc.id}
                    showBalances={showBalances}
                    isMutating={deleteAccount.isPending}
                    onSelect={() =>
                      setSelectedAccountId(
                        selectedAccountId === acc.id ? null : acc.id,
                      )
                    }
                    onEdit={() => setEditingAccount(acc)}
                    onDelete={() => setDeletingAccount(acc)}
                  />
                ))}
              </View>
            )}

            <AccountStats accounts={accounts} showBalances={showBalances} />
          </>
        )}
      </ScrollView>

      <EditAccountSheet
        open={Boolean(editingAccount)}
        account={editingAccount}
        onClose={() => setEditingAccount(null)}
      />

      <DialogDelete
        open={Boolean(deletingAccount)}
        title="Hapus Rekening"
        description={`Apakah Anda yakin ingin menghapus rekening "${deletingAccount?.name ?? ""}"?`}
        onClose={() => {
          if (!deleteAccount.isPending) setDeletingAccount(null);
        }}
        onDelete={() => void handleConfirmDelete()}
        isLoading={deleteAccount.isPending}
      />
    </View>
  );
}
