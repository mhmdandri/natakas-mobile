import { useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Text,
  View,
} from "react-native";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import {
  AlertCircle,
  Calendar,
  Check,
  Clock,
  Shield,
  UserCheck,
  Users,
  X,
} from "lucide-react-native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { useInvitationPreview } from "@/hooks/useGroupsQuery";
import { usePreferences } from "@/providers/PreferencesProvider";
import { Failure } from "@/lib/api";
import type { InvitationPreview, PendingInvitation } from "@/types/group";

function parseTokenInput(raw: string): { token: string; groupId?: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { token: "" };
  try {
    if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
      const url = new URL(trimmed);
      const tokenParam = url.searchParams.get("accept_token");
      const groupParam = url.searchParams.get("group_id") ?? undefined;
      if (tokenParam) {
        return { token: tokenParam.trim(), groupId: groupParam?.trim() };
      }
    }
  } catch {
    // fallback
  }
  return { token: trimmed };
}

function formatDateTime(isoDate?: string): string {
  if (!isoDate) return "";
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime()) || parsed.getUTCFullYear() <= 1900) {
    return "";
  }
  try {
    return format(parsed, "dd MMM yyyy, HH:mm", { locale: idLocale });
  } catch {
    return "";
  }
}

function getInactiveMessage(status: string): string | null {
  switch (status) {
    case "accepted":
      return "Undangan ini sudah Anda terima sebelumnya.";
    case "declined":
      return "Undangan ini sudah Anda tolak sebelumnya.";
    case "revoked":
      return "Undangan ini telah dibatalkan oleh admin grup.";
    case "expired":
      return "Undangan ini sudah kedaluwarsa. Minta admin grup mengirim undangan baru.";
    default:
      return status !== "pending" ? "Undangan ini sudah tidak berlaku." : null;
  }
}

type AcceptTokenModalProps = {
  open: boolean;
  onClose: () => void;
  initialToken?: string;
  initialGroupId?: string;
  pendingInvitations?: PendingInvitation[];
  onAccept: (payload: { token: string; group_id?: string }) => Promise<void>;
  onDecline?: (token: string) => Promise<void>;
  isLoading?: boolean;
};

function AcceptTokenForm({
  onClose,
  initialToken = "",
  initialGroupId = "",
  pendingInvitations = [],
  onAccept,
  onDecline,
  isLoading = false,
}: Omit<AcceptTokenModalProps, "open">) {
  const { isDark } = usePreferences();
  const [tokenInput, setTokenInput] = useState(initialToken);
  const [activeAction, setActiveAction] = useState<"accept" | "decline" | null>(
    null,
  );

  const parsed = useMemo(() => parseTokenInput(tokenInput), [tokenInput]);
  const effectiveGroupId = parsed.groupId || initialGroupId.trim() || undefined;

  const previewQuery = useInvitationPreview(
    parsed.token,
    effectiveGroupId,
    true,
  );

  const localMatch = useMemo<InvitationPreview | null>(() => {
    if (!parsed.token) return null;
    const found = pendingInvitations.find((inv) => inv.token === parsed.token);
    if (!found) return null;
    return { ...found, member_count: 0 };
  }, [parsed.token, pendingInvitations]);

  const preview = previewQuery.data ?? localMatch;
  const inactiveMessage = preview ? getInactiveMessage(preview.status) : null;

  const previewError = useMemo(() => {
    if (!previewQuery.error) return null;
    if (previewQuery.error instanceof Failure) {
      if (previewQuery.error.status === 403) {
        return "Undangan ini ditujukan untuk alamat email lain.";
      }
      if (previewQuery.error.status === 404) {
        return "Undangan tidak ditemukan. Pastikan link atau token benar.";
      }
      if (previewQuery.error.status === 400) {
        return "Link atau token undangan tidak valid.";
      }
    }
    return "Tidak dapat memuat detail undangan.";
  }, [previewQuery.error]);

  const canAct =
    Boolean(parsed.token) &&
    !isLoading &&
    !previewQuery.isFetching &&
    !previewError &&
    !inactiveMessage;

  const cameFromLink = Boolean(initialToken.trim());
  const mutedColor = isDark ? "#a1a1aa" : "#71717a";

  return (
    <View className="w-full max-w-md rounded-xl border border-border bg-card p-5 shadow-xl">
      <View className="mb-3 flex-row items-start justify-between gap-2">
        <View className="flex-1">
          <Text className="text-base font-semibold text-foreground">
            {cameFromLink
              ? "Konfirmasi Undangan Grup"
              : "Gabung Grup via Undangan"}
          </Text>
          <Text className="mt-0.5 text-xs text-muted-foreground">
            {cameFromLink
              ? "Periksa detail undangan grup di bawah sebelum menerima atau menolak."
              : "Tempel link atau kode token undangan untuk melihat detail grup."}
          </Text>
        </View>
        <Pressable
          hitSlop={8}
          disabled={isLoading}
          onPress={onClose}
          className="p-1"
        >
          <X size={18} color={mutedColor} />
        </Pressable>
      </View>

      <View className="gap-3.5">
        {!cameFromLink && (
          <View className="gap-1.5">
            <Text className="text-xs font-medium text-muted-foreground">
              Link atau Token Undangan
            </Text>
            <Input
              value={tokenInput}
              onChangeText={setTokenInput}
              placeholder="Tempel link undangan atau token UUID..."
              autoCapitalize="none"
              editable={!isLoading}
            />
            <Text className="text-[11px] text-muted-foreground">
              Email akun Anda harus sesuai dengan email tujuan undangan.
            </Text>
          </View>
        )}

        {previewQuery.isFetching && !preview && (
          <View className="gap-2.5 rounded-xl border border-border bg-muted/30 p-3.5">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3.5 w-48" />
            <Skeleton className="h-3.5 w-36" />
          </View>
        )}

        {preview && (
          <View className="gap-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-3.5 dark:border-emerald-500/30 dark:bg-emerald-950/20">
            <View className="flex-row items-start gap-3">
              <View className="h-10 w-10 items-center justify-center rounded-xl bg-emerald-600/15">
                <Users size={18} color={isDark ? "#34d399" : "#059669"} />
              </View>
              <View className="min-w-0 flex-1 gap-1">
                <Text className="text-base font-semibold text-foreground">
                  {preview.group_name}
                </Text>
                <View className="flex-row flex-wrap gap-1.5">
                  {preview.group_type ? (
                    <Badge variant="outline">{preview.group_type}</Badge>
                  ) : null}
                  <Badge variant="secondary">
                    <View className="flex-row items-center gap-1">
                      <Shield size={11} color={mutedColor} />
                      <Text className="text-[11px] font-medium capitalize text-secondary-foreground">
                        {preview.role}
                      </Text>
                    </View>
                  </Badge>
                </View>
              </View>
            </View>

            <View className="gap-1.5 border-t border-emerald-200/60 pt-2.5 dark:border-emerald-500/20">
              <View className="flex-row items-center gap-2">
                <UserCheck
                  size={13}
                  color={isDark ? "#34d399" : "#059669"}
                />
                <Text className="text-xs text-muted-foreground">
                  Diundang oleh{" "}
                  <Text className="font-medium text-foreground">
                    {preview.inviter_name}
                  </Text>
                </Text>
              </View>
              {formatDateTime(preview.group_created_at) ? (
                <View className="flex-row items-center gap-2">
                  <Calendar size={13} color={mutedColor} />
                  <Text className="text-xs text-muted-foreground">
                    Grup dibuat pada {formatDateTime(preview.group_created_at)}
                  </Text>
                </View>
              ) : null}
              {preview.member_count > 0 && (
                <View className="flex-row items-center gap-2">
                  <Users size={13} color={mutedColor} />
                  <Text className="text-xs text-muted-foreground">
                    {preview.member_count} anggota aktif saat ini
                  </Text>
                </View>
              )}
              {formatDateTime(preview.expired_at) &&
              preview.status === "pending" ? (
                <View className="flex-row items-center gap-2">
                  <Clock size={13} color={mutedColor} />
                  <Text className="text-xs text-muted-foreground">
                    Berlaku hingga {formatDateTime(preview.expired_at)}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
        )}

        {inactiveMessage && (
          <View className="flex-row items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 dark:border-amber-700/60 dark:bg-amber-950/40">
            <AlertCircle size={15} color="#d97706" />
            <Text className="flex-1 text-xs text-amber-900 dark:text-amber-200">
              {inactiveMessage}
            </Text>
          </View>
        )}

        {previewError && !preview && (
          <View className="flex-row items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 dark:border-red-800/60 dark:bg-red-950/40">
            <AlertCircle size={15} color="#dc2626" />
            <Text className="flex-1 text-xs text-red-800 dark:text-red-200">
              {previewError}
            </Text>
          </View>
        )}

        <View className="flex-row gap-2 pt-1">
          {onDecline && (
            <Button
              variant="outline"
              disabled={!canAct}
              loading={isLoading && activeAction === "decline"}
              onPress={async () => {
                setActiveAction("decline");
                try {
                  await onDecline(parsed.token);
                } finally {
                  setActiveAction(null);
                }
              }}
              className="flex-1"
            >
              <X size={15} color={isDark ? "#fafafa" : "#18181b"} />
              <Text className="text-sm font-medium text-foreground">Tolak</Text>
            </Button>
          )}
          <Button
            disabled={!canAct}
            loading={isLoading && activeAction === "accept"}
            onPress={async () => {
              setActiveAction("accept");
              try {
                await onAccept({
                  token: parsed.token,
                  group_id: preview?.group_id || effectiveGroupId,
                });
              } finally {
                setActiveAction(null);
              }
            }}
            className="flex-1"
          >
            <Check size={15} color="#ffffff" />
            <Text className="text-sm font-medium text-white">Terima</Text>
          </Button>
        </View>
      </View>
    </View>
  );
}

export function AcceptTokenModal(props: AcceptTokenModalProps) {
  const { open, onClose, isLoading = false } = props;
  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!isLoading) onClose();
      }}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1 items-center justify-center bg-black/50 px-5"
      >
        {open && (
          <AcceptTokenForm
            key={`${props.initialToken ?? ""}-${props.initialGroupId ?? ""}`}
            {...props}
          />
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
}
