import { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { Tabs, router, usePathname } from "expo-router";
import { CreditCard, Users } from "lucide-react-native";
import { BottomTabs } from "@/components/layout/BottomTabs";
import {
  FloatingActionMenu,
  getTransactionFloatingOptions,
  type FloatingActionMenuOption,
} from "@/components/ui/FloatingActionMenu";
import { TransactionSheet } from "@/components/transactions/TransactionSheet";
import { TransferFormModal } from "@/components/transactions/TransferFormModal";
import { AddAccountModal } from "@/components/accounts/AddAccountModal";
import { AddGroupModal } from "@/components/groups/AddGroupModal";
import { AcceptTokenModal } from "@/components/groups/AcceptTokenModal";
import { useModal } from "@/providers/ModalProvider";
import { useToast } from "@/providers/ToastProvider";
import { useAssistant } from "@/providers/AssistantProvider";
import {
  useAcceptInvitation,
  useCreateGroup,
  useDeclineInvitation,
  usePendingInvitations,
} from "@/hooks/useGroupsQuery";
import { getErrorMessage } from "@/lib/api";

export default function TabsLayout() {
  const pathname = usePathname();
  const { isOpen, openModal, closeModal, payloads } = useModal();
  const { toastError, toastSuccess } = useToast();
  const { setFabMenuOpen } = useAssistant();
  const [fabOpen, setFabOpen] = useState(false);

  useEffect(() => {
    setFabMenuOpen(fabOpen);
    return () => setFabMenuOpen(false);
  }, [fabOpen, setFabMenuOpen]);

  const createGroup = useCreateGroup();
  const acceptInvitation = useAcceptInvitation();
  const declineInvitation = useDeclineInvitation();
  const pendingInvitationsQuery = usePendingInvitations(isOpen("joinGroup"));

  const isDashboard = pathname === "/" || pathname === "/index";
  const isTransactions = pathname.startsWith("/transactions");
  const isAccounts = pathname.startsWith("/accounts");
  const isGroups = pathname === "/groups";

  const showFab = isDashboard || isTransactions || isAccounts || isGroups;

  const fabOptions = useMemo<FloatingActionMenuOption[]>(() => {
    const personalTxOptions = getTransactionFloatingOptions({
      onTransfer: () => openModal("transfer"),
      onIncome: () =>
        openModal("transaction", { type: "income", scope: "personal" }),
      onExpense: () =>
        openModal("transaction", { type: "expense", scope: "personal" }),
    });

    if (isDashboard || isTransactions) {
      return personalTxOptions;
    }
    if (isAccounts) {
      return [
        {
          id: "add-account",
          label: "Tambah Rekening",
          icon: CreditCard,
          badgeClass: "bg-teal-500/15",
          iconColorLight: "#0d9488",
          iconColorDark: "#2dd4bf",
          onSelect: () => openModal("account", { scope: "personal" }),
        },
        ...personalTxOptions,
      ];
    }
    if (isGroups) {
      return [
        {
          id: "add-group",
          label: "Buat Grup",
          icon: Users,
          badgeClass: "bg-emerald-500/15",
          iconColorLight: "#059669",
          iconColorDark: "#34d399",
          onSelect: () => openModal("group"),
        },
      ];
    }
    return [];
  }, [isAccounts, isDashboard, isGroups, isTransactions, openModal]);

  const txPayload = payloads.transaction;
  const editTxPayload = payloads.editTransaction;
  const transferPayload = payloads.transfer;
  const accountPayload = payloads.account;
  const joinPayload = payloads.joinGroup;

  return (
    <View className="flex-1 bg-background">
      <Tabs
        tabBar={(props) => <BottomTabs {...props} />}
        screenOptions={{ headerShown: false }}
      >
        <Tabs.Screen name="index" options={{ title: "Home" }} />
        <Tabs.Screen name="transactions" options={{ title: "Transaksi" }} />
        <Tabs.Screen name="assistant" options={{ title: "Nata AI" }} />
        <Tabs.Screen name="accounts" options={{ title: "Rekening" }} />
        <Tabs.Screen name="reports" options={{ title: "Laporan" }} />
        <Tabs.Screen name="groups" options={{ title: "Grup" }} />
        <Tabs.Screen name="split-bills" options={{ title: "Split Bill" }} />
      </Tabs>

      {showFab && fabOptions.length > 0 && (
        <FloatingActionMenu
          options={fabOptions}
          open={fabOpen}
          onOpenChange={setFabOpen}
        />
      )}

      {/* Global Modals (exact mirror of web useModalStore modals) */}
      <TransactionSheet
        open={isOpen("transaction")}
        mode="create"
        defaultType={txPayload?.type ?? "expense"}
        scope={txPayload?.scope ?? "personal"}
        groupId={txPayload?.groupId ?? null}
        isGroupAdmin={txPayload?.isGroupAdmin ?? false}
        onClose={() => closeModal("transaction")}
      />

      <TransactionSheet
        open={isOpen("editTransaction")}
        mode="edit"
        transaction={editTxPayload?.transaction ?? null}
        isGroupAdmin={editTxPayload?.isGroupAdmin ?? false}
        onClose={() => closeModal("editTransaction")}
      />

      <TransferFormModal
        open={isOpen("transfer")}
        defaultFromAccountId={transferPayload?.defaultFromAccountId}
        defaultToAccountId={transferPayload?.defaultToAccountId}
        onClose={() => closeModal("transfer")}
      />

      <AddAccountModal
        open={isOpen("account")}
        scope={accountPayload?.scope ?? "personal"}
        groupId={accountPayload?.groupId ?? null}
        onClose={() => closeModal("account")}
      />

      <AddGroupModal
        open={isOpen("group")}
        onClose={() => closeModal("group")}
        isLoading={createGroup.isPending}
        onSubmit={async (data) => {
          try {
            const res = await createGroup.mutateAsync(data);
            toastSuccess("Grup berhasil dibuat");
            closeModal("group");
            if (res.data?.id) {
              router.push({
                pathname: "/groups/[id]",
                params: { id: res.data.id },
              });
            }
            return true;
          } catch (e) {
            toastError(getErrorMessage(e, "Gagal membuat grup."));
            return false;
          }
        }}
      />

      <AcceptTokenModal
        open={isOpen("joinGroup")}
        onClose={() => closeModal("joinGroup")}
        initialToken={joinPayload?.initialToken}
        initialGroupId={joinPayload?.initialGroupId}
        pendingInvitations={pendingInvitationsQuery.data ?? []}
        isLoading={acceptInvitation.isPending || declineInvitation.isPending}
        onAccept={async (payload) => {
          try {
            await acceptInvitation.mutateAsync(payload);
            toastSuccess("Berhasil bergabung dengan grup");
            closeModal("joinGroup");
          } catch (e) {
            toastError(getErrorMessage(e, "Gagal menerima undangan."));
          }
        }}
        onDecline={async (token) => {
          try {
            await declineInvitation.mutateAsync(token);
            toastSuccess("Undangan ditolak");
            closeModal("joinGroup");
          } catch (e) {
            toastError(getErrorMessage(e, "Gagal menolak undangan."));
          }
        }}
      />
    </View>
  );
}
