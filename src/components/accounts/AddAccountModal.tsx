import { useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { X } from "lucide-react-native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { SelectField } from "@/components/ui/SelectModal";
import { CURRENCIES, getAccountNumberFieldMeta } from "@/lib/accountHelpers";
import { useCreateAccount } from "@/hooks/useAccountsQuery";
import { usePreferences } from "@/providers/PreferencesProvider";
import { useToast } from "@/providers/ToastProvider";
import { getErrorMessage } from "@/lib/api";
import type { AccountType, Scope } from "@/types/account";

type AddAccountModalProps = {
  open: boolean;
  onClose: () => void;
  scope?: Scope;
  groupId?: string | null;
  onSuccess?: () => void;
};

function AddAccountForm({
  onClose,
  scope = "personal",
  groupId = null,
  onSuccess,
}: Omit<AddAccountModalProps, "open">) {
  const { prefs, isDark } = usePreferences();
  const { toastError, toastSuccess } = useToast();
  const createAccount = useCreateAccount();

  const [name, setName] = useState("");
  const [number, setNumber] = useState("");
  const [type, setType] = useState<AccountType>("bank");
  const [currency, setCurrency] = useState(prefs.currency || "IDR");
  const [firstBalance, setFirstBalance] = useState("0");
  const numberFieldMeta = getAccountNumberFieldMeta(type);

  const handleSubmit = async () => {
    if (createAccount.isPending) return;
    if (!name.trim()) {
      toastError("Nama rekening wajib diisi");
      return;
    }
    const parsedBalance = Number(String(firstBalance).replace(",", "."));
    if (!Number.isFinite(parsedBalance) || parsedBalance < 0) {
      toastError("Saldo awal tidak valid");
      return;
    }

    try {
      await createAccount.mutateAsync({
        name: name.trim(),
        number: type === "cash" ? null : number.trim() || null,
        type,
        currency: currency || "IDR",
        first_balance: parsedBalance,
        scope,
        group_id: scope === "group" ? groupId : null,
        is_shared: scope === "group",
        is_active: true,
      });
      toastSuccess(
        scope === "group"
          ? "Rekening grup berhasil ditambahkan"
          : "Akun berhasil ditambahkan",
      );
      onClose();
      onSuccess?.();
    } catch (e) {
      toastError(getErrorMessage(e, "Gagal menambahkan rekening."));
    }
  };

  return (
    <View className="max-h-[90%] w-full max-w-md rounded-xl border border-border bg-card p-5 shadow-xl">
      <View className="mb-4 flex-row items-center justify-between">
        <Text className="text-lg font-semibold text-foreground">
          Tambah Rekening Baru
        </Text>
        <Pressable
          hitSlop={8}
          disabled={createAccount.isPending}
          onPress={onClose}
          className="rounded-lg p-1.5"
        >
          <X size={18} color={isDark ? "#a1a1aa" : "#71717a"} />
        </Pressable>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="gap-4"
      >
        <View className="gap-1.5">
          <Text className="text-sm text-muted-foreground">Nama Rekening</Text>
          <Input
            value={name}
            onChangeText={setName}
            placeholder="Contoh: BCA - Main"
            editable={!createAccount.isPending}
          />
        </View>

        <View className="gap-1.5">
          <Text className="text-sm text-muted-foreground">Tipe Rekening</Text>
          <SelectField
            title="Tipe Rekening"
            value={type}
            onValueChange={(v) => {
              const nextType = v as AccountType;
              setType(nextType);
              if (nextType === "cash") setNumber("");
            }}
            disabled={createAccount.isPending}
            options={[
              { value: "bank", label: "Bank" },
              { value: "e-wallet", label: "E-Wallet" },
              { value: "cash", label: "Cash" },
            ]}
          />
        </View>

        {numberFieldMeta.visible && (
          <View className="gap-1.5">
            <Text className="text-sm text-muted-foreground">
              {numberFieldMeta.label}
            </Text>
            <Input
              value={number}
              onChangeText={setNumber}
              placeholder={numberFieldMeta.placeholder}
              maxLength={50}
              editable={!createAccount.isPending}
            />
          </View>
        )}

        <View className="gap-1.5">
          <Text className="text-sm text-muted-foreground">Mata Uang</Text>
          <SelectField
            title="Pilih Mata Uang"
            value={currency}
            onValueChange={setCurrency}
            searchable
            disabled={createAccount.isPending}
            options={CURRENCIES.map((c) => ({
              value: c.code,
              label: c.label,
              badge: c.symbol,
            }))}
          />
        </View>

        <View className="gap-1.5">
          <Text className="text-sm text-muted-foreground">Saldo Awal</Text>
          <Input
            value={firstBalance}
            onChangeText={setFirstBalance}
            placeholder="0"
            keyboardType="decimal-pad"
            editable={!createAccount.isPending}
          />
        </View>

        <View className="flex-row gap-2.5 pt-2">
          <Button
            variant="outline"
            label="Batal"
            onPress={onClose}
            disabled={createAccount.isPending}
            className="flex-1"
          />
          <Button
            label="Tambah Rekening"
            onPress={() => void handleSubmit()}
            loading={createAccount.isPending}
            className="flex-1"
          />
        </View>
      </ScrollView>
    </View>
  );
}

export function AddAccountModal({
  open,
  onClose,
  scope = "personal",
  groupId = null,
  onSuccess,
}: AddAccountModalProps) {
  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1 items-center justify-center bg-black/50 px-4 py-6"
      >
        {open && (
          <AddAccountForm
            onClose={onClose}
            scope={scope}
            groupId={groupId}
            onSuccess={onSuccess}
          />
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
}
