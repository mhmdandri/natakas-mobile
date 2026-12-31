import { useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { X } from "lucide-react-native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { SelectField } from "@/components/ui/SelectModal";
import { CURRENCIES, getAccountNumberFieldMeta } from "@/lib/accountHelpers";
import { useUpdateAccount } from "@/hooks/useAccountsQuery";
import { usePreferences } from "@/providers/PreferencesProvider";
import { useToast } from "@/providers/ToastProvider";
import { getErrorMessage } from "@/lib/api";
import type { Account, AccountType } from "@/types/account";

type EditAccountSheetProps = {
  open: boolean;
  account: Account | null;
  onClose: () => void;
};

function EditAccountForm({
  account,
  onClose,
}: {
  account: Account;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { isDark } = usePreferences();
  const { toastError, toastSuccess } = useToast();
  const updateAccount = useUpdateAccount();

  const [name, setName] = useState(account.name);
  const [number, setNumber] = useState(account.number ?? "");
  const [type, setType] = useState<AccountType>(account.type);
  const [currency, setCurrency] = useState(account.currency || "IDR");
  const [isActive, setIsActive] = useState(Boolean(account.is_active));
  const numberFieldMeta = getAccountNumberFieldMeta(type);

  const handleSave = async () => {
    if (updateAccount.isPending) return;
    if (!name.trim()) {
      toastError("Nama akun wajib diisi");
      return;
    }
    try {
      await updateAccount.mutateAsync({
        id: account.id,
        payload: {
          name: name.trim(),
          type,
          number: type === "cash" ? null : number.trim() || null,
          currency,
          is_shared: account.is_shared,
          is_active: isActive,
        },
      });
      toastSuccess("Akun berhasil diperbarui");
      onClose();
    } catch (e) {
      toastError(getErrorMessage(e, "Gagal memperbarui rekening."));
    }
  };

  return (
    <View
      style={{ paddingBottom: Math.max(insets.bottom, 16) }}
      className="max-h-[88%] rounded-t-2xl border-t border-border bg-card"
    >
      <View className="flex-row items-start justify-between border-b border-border px-5 py-4">
        <View className="flex-1 pr-3">
          <Text className="text-lg font-semibold text-foreground">
            Edit account
          </Text>
          <Text className="mt-0.5 text-xs text-muted-foreground">
            Atur perubahan akun anda disini. Klik tombol simpan ketika sudah
            selesai.
          </Text>
        </View>
        <Pressable
          hitSlop={8}
          disabled={updateAccount.isPending}
          onPress={onClose}
          className="rounded-lg p-1.5"
        >
          <X size={18} color={isDark ? "#a1a1aa" : "#71717a"} />
        </Pressable>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="gap-4 px-5 py-4"
      >
        <View className="gap-1.5">
          <Text className="text-sm font-medium text-foreground">Nama Akun</Text>
          <Input
            value={name}
            onChangeText={setName}
            editable={!updateAccount.isPending}
          />
        </View>

        <View className="gap-1.5">
          <Text className="text-sm font-medium text-foreground">
            Tipe Rekening
          </Text>
          <SelectField
            title="Tipe Rekening"
            value={type}
            onValueChange={(v) => {
              const nextType = v as AccountType;
              setType(nextType);
              if (nextType === "cash") setNumber("");
            }}
            disabled={updateAccount.isPending}
            options={[
              { value: "bank", label: "Bank" },
              { value: "e-wallet", label: "E-Wallet" },
              { value: "cash", label: "Cash" },
            ]}
          />
        </View>

        {numberFieldMeta.visible && (
          <View className="gap-1.5">
            <Text className="text-sm font-medium text-foreground">
              {numberFieldMeta.label}
            </Text>
            <Input
              value={number}
              onChangeText={setNumber}
              placeholder={numberFieldMeta.placeholder}
              maxLength={50}
              editable={!updateAccount.isPending}
            />
          </View>
        )}

        <View className="gap-1.5">
          <Text className="text-sm font-medium text-foreground">Mata Uang</Text>
          <SelectField
            title="Pilih Mata Uang"
            value={currency}
            onValueChange={setCurrency}
            searchable
            disabled={updateAccount.isPending}
            options={CURRENCIES.map((c) => ({
              value: c.code,
              label: c.label,
              badge: c.symbol,
            }))}
          />
        </View>

        <View className="flex-row items-center justify-between py-1">
          <View>
            <Text className="text-sm font-medium text-foreground">
              Status Akun
            </Text>
            <Text className="text-xs text-muted-foreground">
              {isActive ? "Aktif" : "Nonaktif"}
            </Text>
          </View>
          <Switch
            value={isActive}
            onValueChange={setIsActive}
            disabled={updateAccount.isPending}
            trackColor={{ false: "#d4d4d8", true: "#059669" }}
            thumbColor="#ffffff"
          />
        </View>
      </ScrollView>

      <View className="gap-2 border-t border-border px-5 pt-3">
        <Button
          label="Save changes"
          onPress={() => void handleSave()}
          loading={updateAccount.isPending}
        />
        <Button
          variant="outline"
          label="Close"
          onPress={onClose}
          disabled={updateAccount.isPending}
        />
      </View>
    </View>
  );
}

export function EditAccountSheet({
  open,
  account,
  onClose,
}: EditAccountSheetProps) {
  return (
    <Modal
      visible={open && Boolean(account)}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1 justify-end bg-black/50"
      >
        {open && account && (
          <EditAccountForm
            key={account.id}
            account={account}
            onClose={onClose}
          />
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
}
