import { useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Plus,
  ReceiptText,
  Trash2,
} from "lucide-react-native";
import { TopNavbar } from "@/components/layout/TopNavbar";
import { SplitBillModal } from "@/components/split-bill/SplitBillModal";
import { SettleShareModal } from "@/components/split-bill/SettleShareModal";
import { DialogDelete } from "@/components/ui/DialogDelete";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAuth } from "@/providers/AuthProvider";
import { usePreferences } from "@/providers/PreferencesProvider";
import { useToast } from "@/providers/ToastProvider";
import {
  useDeleteSplitBill,
  useGenerateShareLink,
  useSplitBills,
  useSplitBillSummary,
} from "@/hooks/useSplitBillsQuery";
import { getErrorMessage, getWebOrigin } from "@/lib/api";
import type { SplitBill, SplitBillShare } from "@/types/splitBill";

function formatRp(amount: number) {
  return `Rp ${Math.round(amount).toLocaleString("id-ID")}`;
}

function getItemsForParticipant(bill: SplitBill, displayName: string) {
  if (bill.split_type !== "itemized" || !bill.items?.length) return [];
  const target = displayName.trim().toLowerCase();
  return bill.items
    .filter((it) =>
      (it.assigned_names ?? []).some((n) => n.trim().toLowerCase() === target),
    )
    .map((it) => {
      const shareCount = Math.max(1, it.assigned_names?.length ?? 1);
      const qtyLabel = it.quantity > 1 ? `${it.quantity}× ` : "";
      const sharedLabel = shareCount > 1 ? ` (÷${shareCount})` : "";
      return `${qtyLabel}${it.name}${sharedLabel}`;
    });
}

function buildShareMessage(
  bill: SplitBill,
  share: SplitBillShare,
  linkUrl: string,
) {
  const personItems = getItemsForParticipant(bill, share.display_name);
  const lines = [
    `Hai ${share.display_name}, ini tagihan Split Bill *${bill.title}*`,
    `Bagianmu: ${formatRp(share.amount_owed)} (dibayar ${bill.paid_by_name})`,
  ];
  if (personItems.length > 0) {
    lines.push(...personItems.map((item) => `• ${item}`));
  }
  lines.push(
    "",
    "Konfirmasi pembayaranmu lewat link ini (berlaku 1x isi):",
    linkUrl,
  );
  return lines.join("\n");
}

export default function SplitBillsScreen() {
  const { user } = useAuth();
  const { isDark } = usePreferences();
  const { toastError, toastSuccess } = useToast();

  const userId = user?.data?.id;
  const [filter, setFilter] = useState<"all" | "open" | "settled">("all");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [expandedBillIds, setExpandedBillIds] = useState<
    Record<string, boolean>
  >({});
  const [settleTarget, setSettleTarget] = useState<{
    bill: SplitBill;
    share: SplitBillShare;
  } | null>(null);
  const [deletingBill, setDeletingBill] = useState<SplitBill | null>(null);

  const billsQuery = useSplitBills(filter, Boolean(userId));
  const summaryQuery = useSplitBillSummary(Boolean(userId));
  const generateLink = useGenerateShareLink();
  const deleteBill = useDeleteSplitBill();

  const bills = billsQuery.data ?? [];
  const summary = summaryQuery.data;
  const mutedColor = isDark ? "#a1a1aa" : "#71717a";
  const fgColor = isDark ? "#fafafa" : "#18181b";

  function toggleExpand(billId: string) {
    setExpandedBillIds((prev) => ({ ...prev, [billId]: !prev[billId] }));
  }

  async function handleCopyShareMessage(bill: SplitBill, share: SplitBillShare) {
    try {
      const res = await generateLink.mutateAsync(share.id);
      const token = res?.data?.token;
      if (!token) throw new Error("Token tidak tersedia");
      const linkUrl = `${getWebOrigin()}/split-bill/pay/${token}`;
      await Clipboard.setStringAsync(buildShareMessage(bill, share, linkUrl));
      toastSuccess(
        `Pesan & link konfirmasi untuk ${share.display_name} disalin!`,
      );
    } catch (err) {
      toastError(getErrorMessage(err, "Gagal membuat atau menyalin link pesan"));
    }
  }

  async function handleConfirmDelete() {
    if (!deletingBill || deleteBill.isPending) return;
    try {
      await deleteBill.mutateAsync(deletingBill.id);
      setDeletingBill(null);
      toastSuccess("Split bill dihapus");
    } catch (err) {
      toastError(getErrorMessage(err, "Gagal menghapus split bill"));
    }
  }

  const handleRefresh = () => {
    void billsQuery.refetch();
    void summaryQuery.refetch();
  };

  return (
    <View className="flex-1 bg-background">
      <TopNavbar
        title="Split Bill"
        description="Bagi tagihan rata atau per item bareng teman"
      />

      <ScrollView
        contentContainerClassName="gap-4 p-4 pb-24"
        refreshControl={
          <RefreshControl
            refreshing={billsQuery.isRefetching || summaryQuery.isRefetching}
            onRefresh={handleRefresh}
            tintColor="#059669"
          />
        }
      >
        {/* Header Action */}
        <View className="flex-row flex-wrap items-center justify-between gap-2.5">
          <View className="flex-row gap-1 rounded-xl border border-border bg-card p-1">
            {(["all", "open", "settled"] as const).map((tab) => (
              <Pressable
                key={tab}
                onPress={() => setFilter(tab)}
                className={`rounded-lg px-3 py-1.5 ${
                  filter === tab ? "bg-emerald-600" : ""
                }`}
              >
                <Text
                  className={`text-xs font-medium ${
                    filter === tab ? "text-white" : "text-muted-foreground"
                  }`}
                >
                  {tab === "all"
                    ? "Semua"
                    : tab === "open"
                      ? "Belum Lunas"
                      : "Lunas"}
                </Text>
              </Pressable>
            ))}
          </View>

          <Pressable
            onPress={() => setIsModalOpen(true)}
            className="flex-row items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 active:bg-emerald-700"
          >
            <Plus size={15} color="#ffffff" />
            <Text className="text-xs font-semibold text-white">
              Buat Split Bill
            </Text>
          </Pressable>
        </View>

        {/* Summary Cards */}
        <View className="gap-3">
          <View className="rounded-xl border border-border bg-card p-4 shadow-sm">
            <Text className="text-xs text-muted-foreground">
              Belum Terkumpul
            </Text>
            <Text className="mt-1 text-2xl font-bold text-amber-500 dark:text-amber-400">
              {formatRp(summary?.total_outstanding ?? 0)}
            </Text>
            <Text className="mt-1 text-[11px] text-muted-foreground">
              {summary?.open_count ?? 0} tagihan aktif
            </Text>
          </View>

          <View className="rounded-xl border border-border bg-card p-4 shadow-sm">
            <Text className="text-xs text-muted-foreground">Sudah Lunas</Text>
            <Text className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {formatRp(summary?.total_collected ?? 0)}
            </Text>
            <Text className="mt-1 text-[11px] text-muted-foreground">
              {summary?.settled_count ?? 0} tagihan selesai
            </Text>
          </View>

          <View className="rounded-xl border border-border bg-card p-4 shadow-sm">
            <Text className="text-xs text-muted-foreground">
              Belum Bayar Teratas
            </Text>
            {summary?.outstanding_by_debtor &&
            summary.outstanding_by_debtor.length > 0 ? (
              <View className="mt-2 gap-1.5">
                {summary.outstanding_by_debtor.slice(0, 3).map((d) => (
                  <View
                    key={d.name}
                    className="flex-row items-center justify-between gap-2"
                  >
                    <Text
                      numberOfLines={1}
                      className="flex-1 text-xs text-foreground"
                    >
                      {d.name}
                    </Text>
                    <Text className="text-xs font-semibold text-amber-500 dark:text-amber-400">
                      {formatRp(d.amount)}
                    </Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text className="mt-2 text-xs text-muted-foreground">
                Semua sudah beres!
              </Text>
            )}
          </View>
        </View>

        {/* Bill List */}
        {billsQuery.isLoading ? (
          <View className="gap-3">
            <Skeleton className="h-44 w-full rounded-xl" />
            <Skeleton className="h-44 w-full rounded-xl" />
          </View>
        ) : bills.length === 0 ? (
          <View className="items-center justify-center rounded-xl border border-border bg-card p-10">
            <ReceiptText
              size={38}
              color={mutedColor}
              style={{ opacity: 0.45 }}
            />
            <Text className="mt-3 text-sm font-medium text-foreground">
              Belum ada split bill
            </Text>
            <Text className="mt-1 text-center text-xs text-muted-foreground">
              Ketuk &ldquo;Buat Split Bill&rdquo; untuk bagi tagihan rata atau
              per item bareng teman.
            </Text>
          </View>
        ) : (
          <View className="gap-4">
            {bills.map((bill) => {
              const isExpanded = Boolean(expandedBillIds[bill.id]);
              return (
                <View
                  key={bill.id}
                  className="rounded-xl border border-border bg-card p-4 shadow-sm"
                >
                  <View className="flex-row items-start justify-between gap-2">
                    <View className="min-w-0 flex-1">
                      <View className="flex-row flex-wrap items-center gap-1.5">
                        <Text
                          numberOfLines={1}
                          className="text-base font-semibold text-foreground"
                        >
                          {bill.title}
                        </Text>
                        <View
                          className={`rounded-full px-2 py-0.5 ${
                            bill.status === "settled"
                              ? "bg-emerald-500/15"
                              : "bg-amber-500/15"
                          }`}
                        >
                          <Text
                            className={`text-[10px] font-semibold ${
                              bill.status === "settled"
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-amber-600 dark:text-amber-400"
                            }`}
                          >
                            {bill.status === "settled"
                              ? "Lunas"
                              : "Belum Lunas"}
                          </Text>
                        </View>
                        <View className="rounded-full border border-border px-2 py-0.5">
                          <Text className="text-[10px] text-muted-foreground">
                            {bill.split_type === "equal"
                              ? "Bagi Rata"
                              : "Per Item"}
                          </Text>
                        </View>
                      </View>
                      <Text className="mt-0.5 text-xs text-muted-foreground">
                        {bill.date} • Dibayar {bill.paid_by_name}
                      </Text>
                    </View>

                    <Text className="shrink-0 text-base font-bold text-foreground">
                      {formatRp(bill.total_amount)}
                    </Text>
                  </View>

                  {bill.description ? (
                    <Text className="mt-2 text-xs text-muted-foreground">
                      {bill.description}
                    </Text>
                  ) : null}

                  {/* Shares */}
                  <View className="mt-3 gap-2 border-t border-border pt-3">
                    {bill.shares.map((sh) => {
                      const personItems = getItemsForParticipant(
                        bill,
                        sh.display_name,
                      );
                      return (
                        <View
                          key={sh.id}
                          className="gap-2 rounded-lg bg-background/60 px-3 py-2.5"
                        >
                          <View className="flex-row items-start justify-between gap-2">
                            <View className="min-w-0 flex-1">
                              <View className="flex-row items-center gap-1.5">
                                <Text
                                  numberOfLines={1}
                                  className="text-xs font-medium text-foreground"
                                >
                                  {sh.display_name}
                                </Text>
                                {sh.is_payer && (
                                  <Text className="text-[10px] text-muted-foreground">
                                    (Pembayar)
                                  </Text>
                                )}
                              </View>

                              {personItems.length > 0 && (
                                <Text className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                                  {personItems.join(" • ")}
                                </Text>
                              )}

                              {!sh.is_paid &&
                                sh.verification_status &&
                                sh.verification_status !== "none" && (
                                  <Text
                                    className={`mt-1 text-[10px] font-medium ${
                                      sh.verification_status === "ocr_matched"
                                        ? "text-emerald-500"
                                        : sh.verification_status ===
                                            "ocr_mismatch"
                                          ? "text-rose-500"
                                          : "text-amber-500"
                                    }`}
                                  >
                                    {sh.verification_status === "ocr_matched"
                                      ? "Bukti transfer perlu dikonfirmasi — "
                                      : sh.verification_status ===
                                          "ocr_mismatch"
                                        ? "⚠ Nominal Tidak Sesuai — "
                                        : sh.payment_method === "cash"
                                          ? "Cash — "
                                          : ""}
                                    {sh.verification_note ||
                                      "Menunggu verifikasi"}
                                  </Text>
                                )}
                            </View>

                            <Text className="shrink-0 text-xs font-semibold text-foreground">
                              {formatRp(sh.amount_owed)}
                            </Text>
                          </View>

                          <View className="flex-row items-center justify-end gap-1.5">
                            {sh.is_paid ? (
                              <View className="flex-row items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5">
                                <CheckCircle2 size={12} color="#10b981" />
                                <Text className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                                  Lunas
                                </Text>
                              </View>
                            ) : (
                              <>
                                <Pressable
                                  onPress={() =>
                                    void handleCopyShareMessage(bill, sh)
                                  }
                                  className="flex-row items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 active:bg-muted"
                                >
                                  <Copy size={12} color={fgColor} />
                                  <Text className="text-[11px] font-medium text-foreground">
                                    {sh.verification_status === "ocr_mismatch"
                                      ? "Kirim Ulang Link"
                                      : "Salin Pesan"}
                                  </Text>
                                </Pressable>
                                <Pressable
                                  onPress={() =>
                                    setSettleTarget({ bill, share: sh })
                                  }
                                  className="rounded-lg bg-emerald-600 px-2.5 py-1.5 active:bg-emerald-700"
                                >
                                  <Text className="text-[11px] font-semibold text-white">
                                    Tandai Lunas
                                  </Text>
                                </Pressable>
                              </>
                            )}
                          </View>
                        </View>
                      );
                    })}
                  </View>

                  {/* Expandable Itemized Breakdown */}
                  {bill.split_type === "itemized" &&
                    bill.items &&
                    bill.items.length > 0 &&
                    isExpanded && (
                      <View className="mt-3 gap-1.5 rounded-lg border border-border bg-background/40 p-3">
                        <Text className="text-[11px] font-semibold text-muted-foreground">
                          Rincian Item Struk
                        </Text>
                        {bill.items.map((it) => (
                          <View
                            key={it.id}
                            className="flex-row items-start justify-between gap-2 border-b border-border/50 pb-1.5"
                          >
                            <View className="min-w-0 flex-1">
                              <Text
                                numberOfLines={1}
                                className="text-xs font-medium text-foreground"
                              >
                                {it.quantity}× {it.name}
                              </Text>
                              <Text className="text-[10px] text-muted-foreground">
                                {formatRp(it.unit_price)}/item • Untuk{" "}
                                {(it.assigned_names ?? []).join(", ")}
                              </Text>
                            </View>
                            <Text className="shrink-0 text-xs font-semibold text-foreground">
                              {formatRp(it.line_total)}
                            </Text>
                          </View>
                        ))}

                        {(bill.tax_amount > 0 ||
                          bill.service_amount > 0 ||
                          bill.discount_amount > 0) && (
                          <View className="gap-0.5 pt-1">
                            {bill.tax_amount > 0 && (
                              <View className="flex-row justify-between">
                                <Text className="text-[11px] text-muted-foreground">
                                  Pajak (proporsional)
                                </Text>
                                <Text className="text-[11px] text-muted-foreground">
                                  {formatRp(bill.tax_amount)}
                                </Text>
                              </View>
                            )}
                            {bill.service_amount > 0 && (
                              <View className="flex-row justify-between">
                                <Text className="text-[11px] text-muted-foreground">
                                  Service (proporsional)
                                </Text>
                                <Text className="text-[11px] text-muted-foreground">
                                  {formatRp(bill.service_amount)}
                                </Text>
                              </View>
                            )}
                            {bill.discount_amount > 0 && (
                              <View className="flex-row justify-between">
                                <Text className="text-[11px] text-emerald-500">
                                  Diskon (proporsional)
                                </Text>
                                <Text className="text-[11px] text-emerald-500">
                                  -{formatRp(bill.discount_amount)}
                                </Text>
                              </View>
                            )}
                          </View>
                        )}
                      </View>
                    )}

                  {/* Footer Actions */}
                  <View className="mt-3 flex-row items-center justify-between gap-2 border-t border-border pt-3">
                    <View>
                      {bill.split_type === "itemized" &&
                        bill.items &&
                        bill.items.length > 0 && (
                          <Pressable
                            onPress={() => toggleExpand(bill.id)}
                            className="flex-row items-center gap-1 rounded-lg px-2 py-1 active:bg-emerald-500/10"
                          >
                            {isExpanded ? (
                              <>
                                <ChevronUp size={14} color="#10b981" />
                                <Text className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                                  Sembunyikan Item
                                </Text>
                              </>
                            ) : (
                              <>
                                <ChevronDown size={14} color="#10b981" />
                                <Text className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                                  Lihat {bill.items.length} Item
                                </Text>
                              </>
                            )}
                          </Pressable>
                        )}
                    </View>

                    <Pressable
                      onPress={() => setDeletingBill(bill)}
                      accessibilityLabel="Hapus split bill"
                      className="rounded-lg border border-border p-2 active:border-rose-500/50"
                    >
                      <Trash2 size={14} color={mutedColor} />
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      <SplitBillModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />

      <SettleShareModal
        open={Boolean(settleTarget)}
        bill={settleTarget?.bill ?? null}
        share={settleTarget?.share ?? null}
        onClose={() => setSettleTarget(null)}
      />

      <DialogDelete
        open={Boolean(deletingBill)}
        title="Hapus Split Bill"
        description={
          deletingBill
            ? `Apakah Anda yakin ingin menghapus split bill "${deletingBill.title}"?`
            : undefined
        }
        onClose={() => {
          if (!deleteBill.isPending) setDeletingBill(null);
        }}
        onDelete={() => void handleConfirmDelete()}
        isLoading={deleteBill.isPending}
      />
    </View>
  );
}
