import { useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  View,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import {
  AlertTriangle,
  Check,
  Copy,
  MailCheck,
  X,
} from "lucide-react-native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { SelectField } from "@/components/ui/SelectModal";
import { usePreferences } from "@/providers/PreferencesProvider";
import { useToast } from "@/providers/ToastProvider";
import { getWebOrigin } from "@/lib/api";
import type { GroupInvitation } from "@/types/group";

export type CreatedInvitationResult = {
  invitation: GroupInvitation;
  emailSent?: boolean;
};

type AddMemberModalProps = {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: {
    invitee_email: string;
    role: "admin" | "member";
  }) => Promise<CreatedInvitationResult | null>;
  isLoading?: boolean;
};

export function AddMemberModal({
  open,
  onClose,
  onSubmit,
  isLoading = false,
}: AddMemberModalProps) {
  const { isDark } = usePreferences();
  const { toastSuccess } = useToast();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"admin" | "member">("member");
  const [createdResult, setCreatedResult] =
    useState<CreatedInvitationResult | null>(null);
  const [copiedField, setCopiedField] = useState<"link" | "token" | null>(null);

  const resetAndClose = () => {
    setEmail("");
    setRole("member");
    setCreatedResult(null);
    setCopiedField(null);
    onClose();
  };

  const handleSubmit = async () => {
    const trimmed = email.trim();
    if (!trimmed || isLoading) return;
    const res = await onSubmit({ invitee_email: trimmed, role });
    if (res?.invitation) {
      setCreatedResult(res);
    }
  };

  const handleCopy = async (
    value: string,
    field: "link" | "token",
    message: string,
  ) => {
    await Clipboard.setStringAsync(value);
    setCopiedField(field);
    toastSuccess(message);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const mutedColor = isDark ? "#a1a1aa" : "#71717a";
  const createdInvitation = createdResult?.invitation ?? null;
  const inviteLink = createdInvitation
    ? `${getWebOrigin()}/dashboard/groups?accept_token=${encodeURIComponent(createdInvitation.token)}&group_id=${encodeURIComponent(createdInvitation.group_id)}`
    : "";

  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!isLoading) resetAndClose();
      }}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1 items-center justify-center bg-black/50 px-5"
      >
        <View className="w-full max-w-md rounded-xl border border-border bg-card p-5 shadow-xl">
          <View className="mb-4 flex-row items-center justify-between">
            <Text className="text-lg font-semibold text-foreground">
              {createdInvitation ? "Undangan Berhasil Dibuat" : "Undang Anggota"}
            </Text>
            <Pressable
              hitSlop={8}
              disabled={isLoading}
              onPress={resetAndClose}
              className="p-1"
            >
              <X size={18} color={mutedColor} />
            </Pressable>
          </View>

          {createdInvitation ? (
            <View className="gap-4">
              {createdResult?.emailSent ? (
                <View className="flex-row items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-800/60 dark:bg-emerald-950/30">
                  <MailCheck size={16} color="#059669" />
                  <Text className="flex-1 text-xs text-emerald-900 dark:text-emerald-200">
                    Email undangan telah dikirim ke{" "}
                    <Text className="font-semibold">
                      {createdInvitation.invitee_email}
                    </Text>
                    . Anda juga dapat menyalin token di bawah ini.
                  </Text>
                </View>
              ) : (
                <View className="flex-row items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-800/60 dark:bg-amber-950/30">
                  <AlertTriangle size={16} color="#d97706" />
                  <Text className="flex-1 text-xs text-amber-900 dark:text-amber-200">
                    Undangan untuk{" "}
                    <Text className="font-semibold">
                      {createdInvitation.invitee_email}
                    </Text>{" "}
                    berhasil dibuat. Bagikan token di bawah secara manual.
                  </Text>
                </View>
              )}

              <View className="gap-1.5">
                <Text className="text-xs text-muted-foreground">
                  Link Undangan
                </Text>
                <View className="flex-row gap-2">
                  <Input
                    value={inviteLink}
                    editable={false}
                    className="flex-1 text-xs"
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    onPress={() =>
                      void handleCopy(inviteLink, "link", "Link undangan disalin")
                    }
                    className="h-11 w-11"
                  >
                    {copiedField === "link" ? (
                      <Check size={16} color="#059669" />
                    ) : (
                      <Copy size={16} color={mutedColor} />
                    )}
                  </Button>
                </View>
              </View>

              <View className="gap-1.5">
                <Text className="text-xs text-muted-foreground">
                  Token Undangan
                </Text>
                <View className="flex-row gap-2">
                  <Input
                    value={createdInvitation.token}
                    editable={false}
                    className="flex-1 text-xs"
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    onPress={() =>
                      void handleCopy(
                        createdInvitation.token,
                        "token",
                        "Token undangan disalin",
                      )
                    }
                    className="h-11 w-11"
                  >
                    {copiedField === "token" ? (
                      <Check size={16} color="#059669" />
                    ) : (
                      <Copy size={16} color={mutedColor} />
                    )}
                  </Button>
                </View>
              </View>

              <Text className="text-[11px] text-muted-foreground">
                Penerima yang sudah memiliki akun juga dapat langsung menerimanya
                di menu Notifikasi atau Grup saat login.
              </Text>

              <Button label="Selesai" onPress={resetAndClose} />
            </View>
          ) : (
            <View className="gap-4">
              <View className="gap-1.5">
                <Text className="text-sm text-muted-foreground">
                  Email Anggota
                </Text>
                <Input
                  value={email}
                  onChangeText={setEmail}
                  placeholder="user@email.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  editable={!isLoading}
                />
              </View>

              <View className="gap-1.5">
                <Text className="text-sm text-muted-foreground">Peran</Text>
                <SelectField
                  title="Pilih Peran"
                  value={role}
                  onValueChange={(v) => setRole(v as "admin" | "member")}
                  disabled={isLoading}
                  options={[
                    {
                      value: "member",
                      label: "Member",
                      sublabel: "Catat & lihat transaksi",
                    },
                    {
                      value: "admin",
                      label: "Admin",
                      sublabel: "Kelola grup & undang anggota",
                    },
                  ]}
                />
              </View>

              <View className="flex-row gap-2.5 pt-2">
                <Button
                  variant="outline"
                  label="Batal"
                  onPress={resetAndClose}
                  disabled={isLoading}
                  className="flex-1"
                />
                <Button
                  label="Kirim Undangan"
                  onPress={() => void handleSubmit()}
                  loading={isLoading}
                  disabled={!email.trim()}
                  className="flex-1"
                />
              </View>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
