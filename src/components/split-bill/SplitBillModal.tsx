import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Plus, Trash2, Users, X } from "lucide-react-native";
import { SelectField } from "@/components/ui/SelectModal";
import { useAuth } from "@/providers/AuthProvider";
import { usePreferences } from "@/providers/PreferencesProvider";
import { useToast } from "@/providers/ToastProvider";
import { useUserAccounts } from "@/hooks/useAccountsQuery";
import { useCategories } from "@/hooks/useCategoriesQuery";
import { useCreateSplitBill } from "@/hooks/useSplitBillsQuery";
import { getErrorMessage } from "@/lib/api";
import type { SplitBill, SplitType } from "@/types/splitBill";

type ParticipantDraft = {
  key: string;
  name: string;
  user_email: string;
  is_payer: boolean;
};

type ItemDraft = {
  id: string;
  name: string;
  unitPrice: string;
  quantity: string;
  participantKeys: string[];
};

function formatRupiahInput(raw: string) {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function formatRp(amount: number) {
  return `Rp ${Math.round(amount).toLocaleString("id-ID")}`;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

type SplitBillModalProps = {
  open: boolean;
  onClose: () => void;
  onCreated?: (bill: SplitBill) => void;
};

function SplitBillFormBody({
  onClose,
  onCreated,
}: Omit<SplitBillModalProps, "open">) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { isDark } = usePreferences();
  const { toastError, toastSuccess } = useToast();

  const userId = user?.data?.id;
  const payerName = (
    user?.userProfile?.firstName ||
    user?.data?.name ||
    "Saya"
  ).trim();

  const createSplitBill = useCreateSplitBill();
  const accountsQuery = useUserAccounts(userId);
  const categoriesQuery = useCategories(null, Boolean(userId));

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [splitType, setSplitType] = useState<SplitType>("equal");
  const [totalAmount, setTotalAmount] = useState("");
  const [taxAmount, setTaxAmount] = useState("");
  const [serviceAmount, setServiceAmount] = useState("");
  const [discountAmount, setDiscountAmount] = useState("");
  const [date, setDate] = useState(getTodayIso);

  const [participants, setParticipants] = useState<ParticipantDraft[]>([
    { key: "payer", name: payerName, user_email: "", is_payer: true },
  ]);
  const [newParticipantName, setNewParticipantName] = useState("");
  const [items, setItems] = useState<ItemDraft[]>([]);

  const [recordExpense, setRecordExpense] = useState(false);
  const [accountId, setAccountId] = useState("");
  const [categoryId, setCategoryId] = useState("");

  const personalAccounts = useMemo(
    () =>
      (accountsQuery.data?.data ?? []).filter(
        (a) => a.is_active !== false && a.scope !== "group",
      ),
    [accountsQuery.data?.data],
  );

  const expenseCategories = useMemo(
    () =>
      (categoriesQuery.data ?? [])
        .filter((c) => c.type === "expense")
        .sort((a, b) => a.name.localeCompare(b.name)),
    [categoriesQuery.data],
  );

  const itemsSubtotal = useMemo(
    () =>
      items.reduce((sum, it) => {
        const p = Number(it.unitPrice || 0);
        const q = Math.max(1, Number(it.quantity || 1));
        return sum + (Number.isFinite(p) ? p * q : 0);
      }, 0),
    [items],
  );

  const computedTotal = useMemo(() => {
    if (splitType === "equal") return Number(totalAmount || 0);
    return (
      itemsSubtotal +
      Number(taxAmount || 0) +
      Number(serviceAmount || 0) -
      Number(discountAmount || 0)
    );
  }, [
    discountAmount,
    itemsSubtotal,
    serviceAmount,
    splitType,
    taxAmount,
    totalAmount,
  ]);

  const mutedColor = isDark ? "#a1a1aa" : "#71717a";
  const fgColor = isDark ? "#fafafa" : "#18181b";

  function addParticipant() {
    const name = newParticipantName.trim();
    if (!name) return;
    const key = `guest-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setParticipants((prev) => [
      ...prev,
      { key, name, user_email: "", is_payer: false },
    ]);
    setNewParticipantName("");
  }

  function removeParticipant(key: string) {
    setParticipants((prev) => prev.filter((p) => p.key !== key));
    setItems((prev) =>
      prev.map((it) => ({
        ...it,
        participantKeys: it.participantKeys.filter((k) => k !== key),
      })),
    );
  }

  function addItem() {
    const firstKey = participants[0]?.key;
    setItems((prev) => [
      ...prev,
      {
        id: `it-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: "",
        unitPrice: "",
        quantity: "1",
        participantKeys: firstKey ? [firstKey] : [],
      },
    ]);
  }

  function toggleItemParticipant(itemId: string, participantKey: string) {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== itemId) return it;
        const exists = it.participantKeys.includes(participantKey);
        const next = exists
          ? it.participantKeys.filter((k) => k !== participantKey)
          : [...it.participantKeys, participantKey];
        return { ...it, participantKeys: next };
      }),
    );
  }

  async function handleSubmit() {
    if (createSplitBill.isPending) return;
    if (!title.trim()) {
      toastError("Judul split bill wajib diisi");
      return;
    }
    if (participants.length < 2) {
      toastError("Tambahkan minimal 1 teman agar total minimal 2 peserta");
      return;
    }
    if (computedTotal <= 0) {
      toastError("Total tagihan harus lebih besar dari 0");
      return;
    }
    if (splitType === "itemized") {
      if (items.length === 0) {
        toastError("Tambahkan minimal 1 item");
        return;
      }
      for (const it of items) {
        if (!it.name.trim() || Number(it.unitPrice || 0) <= 0) {
          toastError("Nama dan harga setiap item wajib diisi");
          return;
        }
        if (it.participantKeys.length === 0) {
          toastError(`Pilih minimal 1 peserta untuk item "${it.name}"`);
          return;
        }
      }
    }
    if (recordExpense && (!accountId || !categoryId)) {
      toastError("Pilih rekening dan kategori untuk mencatat pengeluaran");
      return;
    }

    try {
      const res = await createSplitBill.mutateAsync({
        title: title.trim(),
        description: description.trim(),
        split_type: splitType,
        total_amount: splitType === "equal" ? Number(totalAmount) : 0,
        tax_amount: splitType === "itemized" ? Number(taxAmount || 0) : 0,
        service_amount:
          splitType === "itemized" ? Number(serviceAmount || 0) : 0,
        discount_amount:
          splitType === "itemized" ? Number(discountAmount || 0) : 0,
        date,
        participants,
        items:
          splitType === "itemized"
            ? items.map((it) => ({
                name: it.name.trim(),
                unit_price: Number(it.unitPrice),
                quantity: Math.max(1, Number(it.quantity || 1)),
                participant_keys: it.participantKeys,
              }))
            : [],
        record_expense: recordExpense,
        ...(recordExpense
          ? { account_id: accountId, category_id: categoryId }
          : {}),
      });
      toastSuccess("Split bill berhasil dibuat");
      onCreated?.(res.data);
      onClose();
    } catch (err) {
      toastError(getErrorMessage(err, "Gagal membuat split bill"));
    }
  }

  return (
    <View
      style={{ paddingBottom: Math.max(insets.bottom, 16) }}
      className="max-h-[92%] rounded-t-2xl border-t border-border bg-card"
    >
      <View className="flex-row items-center justify-between border-b border-border px-5 py-4">
        <Text className="text-base font-semibold text-foreground">
          Buat Split Bill Baru
        </Text>
        <Pressable
          hitSlop={8}
          disabled={createSplitBill.isPending}
          onPress={onClose}
          className="rounded-lg p-1"
        >
          <X size={18} color={mutedColor} />
        </Pressable>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="gap-4 p-5"
      >
        {/* Title & Date */}
        <View className="gap-3">
          <View className="gap-1">
            <Text className="text-xs font-medium text-muted-foreground">
              Judul Tagihan
            </Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Mis. Makan malam bareng"
              placeholderTextColor={mutedColor}
              className="rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground"
            />
          </View>

          <View className="gap-1">
            <Text className="text-xs font-medium text-muted-foreground">
              Tanggal (YYYY-MM-DD)
            </Text>
            <TextInput
              value={date}
              onChangeText={setDate}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={mutedColor}
              className="rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground"
            />
          </View>
        </View>

        {/* Mode Toggle */}
        <View className="flex-row gap-1.5 rounded-xl border border-border bg-background p-1">
          {(["equal", "itemized"] as const).map((mode) => (
            <Pressable
              key={mode}
              onPress={() => setSplitType(mode)}
              className={`flex-1 items-center rounded-lg py-2 ${
                splitType === mode ? "bg-emerald-600" : ""
              }`}
            >
              <Text
                className={`text-xs font-semibold ${
                  splitType === mode ? "text-white" : "text-muted-foreground"
                }`}
              >
                {mode === "equal" ? "Bagi Rata" : "Per Item"}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Participants */}
        <View className="gap-2">
          <View className="flex-row items-center gap-1.5">
            <Users size={14} color={mutedColor} />
            <Text className="text-xs font-medium text-muted-foreground">
              Peserta Patungan ({participants.length})
            </Text>
          </View>

          <View className="flex-row flex-wrap gap-1.5">
            {participants.map((p) => (
              <View
                key={p.key}
                className={`flex-row items-center gap-1.5 rounded-full px-3 py-1 ${
                  p.is_payer
                    ? "bg-emerald-500/15"
                    : "border border-border bg-background"
                }`}
              >
                <Text
                  className={`text-xs font-medium ${
                    p.is_payer
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-foreground"
                  }`}
                >
                  {p.name}
                  {p.is_payer ? " (Kamu)" : ""}
                </Text>
                {!p.is_payer && (
                  <Pressable
                    hitSlop={6}
                    onPress={() => removeParticipant(p.key)}
                  >
                    <X size={12} color={mutedColor} />
                  </Pressable>
                )}
              </View>
            ))}
          </View>

          <View className="flex-row gap-2">
            <TextInput
              value={newParticipantName}
              onChangeText={setNewParticipantName}
              onSubmitEditing={addParticipant}
              returnKeyType="done"
              placeholder="Tambah nama teman (contoh: Cica, Andri)"
              placeholderTextColor={mutedColor}
              className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground"
            />
            <Pressable
              onPress={addParticipant}
              className="flex-row items-center gap-1 rounded-lg border border-border px-3 py-2 active:bg-muted"
            >
              <Plus size={14} color={fgColor} />
              <Text className="text-xs font-medium text-foreground">
                Tambah
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Equal Total */}
        {splitType === "equal" && (
          <View className="gap-2 rounded-xl border border-border bg-background/60 p-3">
            <View className="gap-1">
              <Text className="text-xs font-medium text-muted-foreground">
                Total Tagihan (Rp)
              </Text>
              <TextInput
                value={formatRupiahInput(totalAmount)}
                keyboardType="number-pad"
                onChangeText={(v) => setTotalAmount(v.replace(/\D/g, ""))}
                placeholder="0"
                placeholderTextColor={mutedColor}
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
              />
            </View>
            {participants.length >= 2 && Number(totalAmount) > 0 && (
              <Text className="text-xs text-emerald-600 dark:text-emerald-400">
                Masing-masing sekitar{" "}
                <Text className="font-bold">
                  {formatRp(
                    Math.floor(Number(totalAmount) / participants.length),
                  )}
                </Text>
              </Text>
            )}
          </View>
        )}

        {/* Itemized Editor */}
        {splitType === "itemized" && (
          <View className="gap-3 rounded-xl border border-border bg-background/60 p-3">
            <View className="flex-row items-center justify-between">
              <Text className="text-xs font-semibold text-foreground">
                Daftar Item
              </Text>
              <Pressable
                onPress={addItem}
                className="flex-row items-center gap-1 rounded-lg bg-emerald-600/20 px-2.5 py-1.5 active:opacity-80"
              >
                <Plus size={13} color="#10b981" />
                <Text className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  Tambah Item
                </Text>
              </Pressable>
            </View>

            {items.length === 0 && (
              <Text className="py-2 text-center text-xs text-muted-foreground">
                Belum ada item. Ketuk &ldquo;Tambah Item&rdquo; untuk mulai.
              </Text>
            )}

            {items.map((it) => (
              <View
                key={it.id}
                className="gap-2 rounded-lg border border-border bg-card p-2.5"
              >
                <View className="flex-row items-center gap-2">
                  <TextInput
                    value={it.name}
                    onChangeText={(v) =>
                      setItems((prev) =>
                        prev.map((x) => (x.id === it.id ? { ...x, name: v } : x)),
                      )
                    }
                    placeholder="Nama item"
                    placeholderTextColor={mutedColor}
                    className="flex-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground"
                  />
                  <Pressable
                    hitSlop={6}
                    onPress={() =>
                      setItems((prev) => prev.filter((x) => x.id !== it.id))
                    }
                    className="p-1"
                  >
                    <Trash2 size={15} color="#ef4444" />
                  </Pressable>
                </View>

                <View className="flex-row gap-2">
                  <TextInput
                    value={formatRupiahInput(it.unitPrice)}
                    keyboardType="number-pad"
                    onChangeText={(v) =>
                      setItems((prev) =>
                        prev.map((x) =>
                          x.id === it.id
                            ? { ...x, unitPrice: v.replace(/\D/g, "") }
                            : x,
                        ),
                      )
                    }
                    placeholder="Harga (Rp)"
                    placeholderTextColor={mutedColor}
                    className="flex-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground"
                  />
                  <TextInput
                    value={it.quantity}
                    keyboardType="number-pad"
                    onChangeText={(v) =>
                      setItems((prev) =>
                        prev.map((x) =>
                          x.id === it.id
                            ? { ...x, quantity: v.replace(/\D/g, "") }
                            : x,
                        ),
                      )
                    }
                    placeholder="Qty"
                    placeholderTextColor={mutedColor}
                    className="w-16 rounded-lg border border-border bg-background px-2.5 py-1.5 text-center text-xs text-foreground"
                  />
                </View>

                <View className="flex-row flex-wrap items-center gap-1.5">
                  <Text className="text-[11px] text-muted-foreground">
                    Untuk:
                  </Text>
                  {participants.map((p) => {
                    const active = it.participantKeys.includes(p.key);
                    return (
                      <Pressable
                        key={p.key}
                        onPress={() => toggleItemParticipant(it.id, p.key)}
                        className={`rounded-full px-2.5 py-0.5 ${
                          active
                            ? "bg-emerald-600"
                            : "border border-border bg-background"
                        }`}
                      >
                        <Text
                          className={`text-[11px] font-medium ${
                            active ? "text-white" : "text-muted-foreground"
                          }`}
                        >
                          {p.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))}

            {/* Tax / Service / Discount */}
            <View className="flex-row gap-2 pt-1">
              <View className="flex-1 gap-1">
                <Text className="text-[11px] text-muted-foreground">
                  Pajak (Rp)
                </Text>
                <TextInput
                  value={formatRupiahInput(taxAmount)}
                  keyboardType="number-pad"
                  onChangeText={(v) => setTaxAmount(v.replace(/\D/g, ""))}
                  placeholder="0"
                  placeholderTextColor={mutedColor}
                  className="rounded-lg border border-border bg-background px-2 py-1.5 text-xs text-foreground"
                />
              </View>
              <View className="flex-1 gap-1">
                <Text className="text-[11px] text-muted-foreground">
                  Service (Rp)
                </Text>
                <TextInput
                  value={formatRupiahInput(serviceAmount)}
                  keyboardType="number-pad"
                  onChangeText={(v) => setServiceAmount(v.replace(/\D/g, ""))}
                  placeholder="0"
                  placeholderTextColor={mutedColor}
                  className="rounded-lg border border-border bg-background px-2 py-1.5 text-xs text-foreground"
                />
              </View>
              <View className="flex-1 gap-1">
                <Text className="text-[11px] text-muted-foreground">
                  Diskon (Rp)
                </Text>
                <TextInput
                  value={formatRupiahInput(discountAmount)}
                  keyboardType="number-pad"
                  onChangeText={(v) => setDiscountAmount(v.replace(/\D/g, ""))}
                  placeholder="0"
                  placeholderTextColor={mutedColor}
                  className="rounded-lg border border-border bg-background px-2 py-1.5 text-xs text-foreground"
                />
              </View>
            </View>

            <View className="flex-row items-center justify-between border-t border-border pt-2">
              <Text className="text-xs text-muted-foreground">Total Akhir</Text>
              <Text className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {formatRp(computedTotal)}
              </Text>
            </View>
          </View>
        )}

        {/* Optional Expense Recording */}
        <View className="gap-2.5 rounded-xl border border-border bg-background/60 p-3">
          <View className="flex-row items-center justify-between gap-2">
            <Text className="flex-1 text-xs font-medium text-foreground">
              Catat juga sebagai pengeluaran di rekening saya
            </Text>
            <Switch
              value={recordExpense}
              onValueChange={setRecordExpense}
              trackColor={{ false: "#d4d4d8", true: "#059669" }}
              thumbColor="#ffffff"
            />
          </View>

          {recordExpense && (
            <View className="gap-2">
              <SelectField
                title="Pilih Rekening"
                value={accountId}
                onValueChange={setAccountId}
                placeholder="Pilih rekening"
                options={personalAccounts.map((a) => ({
                  value: a.id,
                  label: `${a.name} (${a.currency})`,
                }))}
              />
              <SelectField
                title="Pilih Kategori Pengeluaran"
                value={categoryId}
                onValueChange={setCategoryId}
                placeholder="Pilih kategori"
                searchable
                options={expenseCategories.map((c) => ({
                  value: c.id,
                  label: c.name,
                }))}
              />
            </View>
          )}
        </View>

        <View className="gap-1">
          <Text className="text-xs font-medium text-muted-foreground">
            Catatan (opsional)
          </Text>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Contoh: Transfer ke Mandiri ya"
            placeholderTextColor={mutedColor}
            className="rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground"
          />
        </View>
      </ScrollView>

      <View className="flex-row justify-end gap-2 border-t border-border px-5 pt-3">
        <Pressable
          onPress={onClose}
          disabled={createSplitBill.isPending}
          className="rounded-lg border border-border px-4 py-2.5 active:bg-muted"
        >
          <Text className="text-xs font-medium text-muted-foreground">
            Batal
          </Text>
        </Pressable>
        <Pressable
          onPress={() => void handleSubmit()}
          disabled={createSplitBill.isPending}
          className="flex-row items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2.5 active:bg-emerald-700 disabled:opacity-50"
        >
          {createSplitBill.isPending && (
            <ActivityIndicator size="small" color="#ffffff" />
          )}
          <Text className="text-xs font-semibold text-white">
            Simpan Split Bill
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

export function SplitBillModal(props: SplitBillModalProps) {
  return (
    <Modal
      visible={props.open}
      transparent
      animationType="slide"
      onRequestClose={props.onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1 justify-end bg-black/50"
      >
        {props.open && <SplitBillFormBody {...props} />}
      </KeyboardAvoidingView>
    </Modal>
  );
}
