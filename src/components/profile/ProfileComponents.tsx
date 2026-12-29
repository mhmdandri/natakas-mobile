import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Switch,
  Text,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import {
  Calendar,
  Camera,
  Computer,
  Edit,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MapPin,
  Moon,
  Phone,
  Save,
  Shield,
  Sun,
  Trash2,
  User2,
  X,
} from "lucide-react-native";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { SelectField } from "@/components/ui/SelectModal";
import { CURRENCIES } from "@/lib/accountHelpers";
import { usePreferences, type ThemeMode } from "@/providers/PreferencesProvider";
import { useChangePassword } from "@/hooks/useProfileMutations";
import { useToast } from "@/providers/ToastProvider";
import { getErrorMessage } from "@/lib/api";
import type { AuthMeResponse } from "@/types/auth";
import type { ProfileUpdatePayload } from "@/types/profile";

export type ProfileTab = "profile" | "security" | "preferences" | "buddy";

export function ProfileHeaderCard({
  userData,
  isEditingProfile,
  onEdit,
  onPickAvatar,
  onDeleteAvatar,
  isUploadingAvatar = false,
  isDeletingAvatar = false,
}: {
  userData: AuthMeResponse;
  isEditingProfile: boolean;
  onEdit: () => void;
  onPickAvatar: () => void;
  onDeleteAvatar: () => void;
  isUploadingAvatar?: boolean;
  isDeletingAvatar?: boolean;
}) {
  const { isDark } = usePreferences();
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);

  const first = userData.userProfile.firstName || userData.data.name;
  const last = userData.userProfile.lastName;
  const displayName = last ? `${first} ${last}` : first;
  const initial = (displayName.charAt(0) || "?").toUpperCase();
  const hasAvatar = Boolean(userData.userProfile.avatarUrl?.trim());
  const isAvatarBusy = isUploadingAvatar || isDeletingAvatar;
  const mutedColor = isDark ? "#a1a1aa" : "#71717a";

  return (
    <>
      <View className="mb-5 overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <LinearGradient
          colors={["#059669", "#047857"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ height: 112, width: "100%" }}
        />

        <View className="px-4 pb-4">
          <View className="-mt-12 mb-3 self-start">
            <Pressable
              disabled={isAvatarBusy}
              onPress={() => setAvatarMenuOpen(true)}
              className="relative"
            >
              <View className="rounded-full border-4 border-card">
                <UserAvatar
                  src={userData.userProfile.avatarUrl}
                  initial={initial}
                  size={88}
                  textClassName="text-3xl"
                />
              </View>
              <View className="absolute bottom-0 right-0 h-8 w-8 items-center justify-center rounded-full border border-border bg-card shadow">
                {isAvatarBusy ? (
                  <ActivityIndicator size="small" color={mutedColor} />
                ) : (
                  <Camera size={15} color={mutedColor} />
                )}
              </View>
            </Pressable>
          </View>

          <Text className="text-2xl font-semibold text-foreground">
            {displayName}
          </Text>
          <Text className="mt-0.5 text-sm text-muted-foreground">
            {userData.data.email}
          </Text>
          <View className="mt-2 flex-row items-center gap-1.5">
            <Calendar size={14} color={mutedColor} />
            <Text className="text-xs text-muted-foreground">
              Member selama {userData.summary.durationMember} bulan
            </Text>
          </View>

          {!isEditingProfile && (
            <Button
              variant="outline"
              onPress={onEdit}
              className="mt-4 w-full"
            >
              <Edit size={15} color={isDark ? "#fafafa" : "#18181b"} />
              <Text className="text-sm font-medium text-foreground">
                Edit Profil
              </Text>
            </Button>
          )}

          {/* 2x2 Stats Grid matching web ProfileHeaderCard */}
          <View className="mt-5 gap-3">
            <View className="flex-row gap-3">
              <View className="flex-1 items-center rounded-lg bg-gray-50 p-3 dark:bg-white/5">
                <Text className="text-2xl font-semibold text-emerald-600 dark:text-emerald-400">
                  {userData.summary.totalTransaction}
                </Text>
                <Text className="text-xs text-muted-foreground">Transaksi</Text>
              </View>
              <View className="flex-1 items-center rounded-lg bg-gray-50 p-3 dark:bg-white/5">
                <Text className="text-2xl font-semibold text-emerald-600 dark:text-emerald-400">
                  {userData.summary.totalAccount}
                </Text>
                <Text className="text-xs text-muted-foreground">Rekening</Text>
              </View>
            </View>
            <View className="flex-row gap-3">
              <View className="flex-1 items-center rounded-lg bg-gray-50 p-3 dark:bg-white/5">
                <Text className="text-2xl font-semibold text-emerald-600 dark:text-emerald-400">
                  {userData.summary.totalGroup}
                </Text>
                <Text className="text-xs text-muted-foreground">Grup</Text>
              </View>
              <View className="flex-1 items-center rounded-lg bg-gray-50 p-3 dark:bg-white/5">
                <Text className="text-2xl font-semibold text-emerald-600 dark:text-emerald-400">
                  {userData.summary.durationMember} bln
                </Text>
                <Text className="text-xs text-muted-foreground">Member</Text>
              </View>
            </View>
          </View>
        </View>
      </View>

      {/* Avatar Actions Sheet */}
      <Modal
        visible={avatarMenuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setAvatarMenuOpen(false)}
      >
        <Pressable
          className="flex-1 items-center justify-center bg-black/45 px-6"
          onPress={() => setAvatarMenuOpen(false)}
        >
          <View className="w-full max-w-xs overflow-hidden rounded-xl border border-border bg-card shadow-xl">
            <Pressable
              onPress={() => {
                setAvatarMenuOpen(false);
                onPickAvatar();
              }}
              className="flex-row items-center gap-3 px-4 py-3.5 active:bg-muted"
            >
              <Camera size={17} color={mutedColor} />
              <Text className="text-sm font-medium text-foreground">
                Ubah Foto
              </Text>
            </Pressable>
            {hasAvatar && (
              <>
                <View className="h-px bg-border" />
                <Pressable
                  onPress={() => {
                    setAvatarMenuOpen(false);
                    onDeleteAvatar();
                  }}
                  className="flex-row items-center gap-3 px-4 py-3.5 active:bg-red-50 dark:active:bg-red-950/30"
                >
                  <Trash2 size={17} color="#ef4444" />
                  <Text className="text-sm font-medium text-red-600 dark:text-red-400">
                    Hapus Foto
                  </Text>
                </Pressable>
              </>
            )}
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

export function ProfileTabs({
  activeTab,
  onChangeTab,
}: {
  activeTab: ProfileTab;
  onChangeTab: (tab: ProfileTab) => void;
}) {
  const tabs: { id: ProfileTab; label: string }[] = [
    { id: "profile", label: "Profil" },
    { id: "security", label: "Keamanan" },
    { id: "preferences", label: "Preferensi" },
    { id: "buddy", label: "Nata Buddy" },
  ];

  return (
    <View className="mb-5 flex-row border-b border-border">
      {tabs.map((tab) => {
        const active = activeTab === tab.id;
        return (
          <Pressable
            key={tab.id}
            onPress={() => onChangeTab(tab.id)}
            className={`mr-2 border-b-2 px-3 py-2.5 ${
              active ? "border-emerald-600" : "border-transparent"
            }`}
          >
            <Text
              className={`text-sm font-medium ${
                active
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-muted-foreground"
              }`}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function ProfileInfoTab({
  isEditing,
  userData,
  formData,
  setFormData,
  onSave,
  onCancel,
  isSaving = false,
}: {
  isEditing: boolean;
  userData: AuthMeResponse;
  formData: ProfileUpdatePayload;
  setFormData: (data: ProfileUpdatePayload) => void;
  onSave: () => void;
  onCancel: () => void;
  isSaving?: boolean;
}) {
  const { isDark } = usePreferences();
  const mutedColor = isDark ? "#a1a1aa" : "#71717a";

  if (!isEditing) {
    return (
      <View className="gap-5 rounded-xl border border-border bg-card p-4 shadow-sm">
        <View className="gap-4">
          <View className="flex-row items-start gap-3">
            <User2 size={18} color={mutedColor} />
            <View className="flex-1">
              <Text className="text-xs text-muted-foreground">Nama Lengkap</Text>
              <Text className="mt-0.5 text-sm text-foreground">
                {userData.userProfile.firstName || userData.data.name}{" "}
                {userData.userProfile.lastName || ""}
              </Text>
            </View>
          </View>

          <View className="flex-row items-start gap-3">
            <Mail size={18} color={mutedColor} />
            <View className="flex-1">
              <Text className="text-xs text-muted-foreground">Email</Text>
              <Text className="mt-0.5 text-sm text-foreground">
                {userData.data.email}
              </Text>
            </View>
          </View>

          <View className="flex-row items-start gap-3">
            <Phone size={18} color={mutedColor} />
            <View className="flex-1">
              <Text className="text-xs text-muted-foreground">No. Telepon</Text>
              <Text className="mt-0.5 text-sm text-foreground">
                {userData.userProfile.phone || "-"}
              </Text>
            </View>
          </View>

          <View className="flex-row items-start gap-3">
            <MapPin size={18} color={mutedColor} />
            <View className="flex-1">
              <Text className="text-xs text-muted-foreground">Alamat</Text>
              <Text className="mt-0.5 text-sm text-foreground">
                {userData.userProfile.address || "-"}
              </Text>
            </View>
          </View>
        </View>

        <View className="border-t border-border pt-4">
          <Text className="mb-1 text-xs text-muted-foreground">Bio</Text>
          <Text className="text-sm text-foreground">
            {userData.userProfile.bio || "-"}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View className="gap-4 rounded-xl border border-border bg-card p-4 shadow-sm">
      <View className="gap-1.5">
        <Text className="text-sm text-muted-foreground">Nama Depan</Text>
        <Input
          value={formData.first_name || ""}
          onChangeText={(v) => setFormData({ ...formData, first_name: v })}
          editable={!isSaving}
        />
      </View>

      <View className="gap-1.5">
        <Text className="text-sm text-muted-foreground">Nama Belakang</Text>
        <Input
          value={formData.last_name || ""}
          onChangeText={(v) => setFormData({ ...formData, last_name: v })}
          editable={!isSaving}
        />
      </View>

      <View className="gap-1.5">
        <Text className="text-sm text-muted-foreground">No. Telepon</Text>
        <Input
          value={formData.phone || ""}
          onChangeText={(v) => setFormData({ ...formData, phone: v })}
          keyboardType="phone-pad"
          editable={!isSaving}
        />
      </View>

      <View className="gap-1.5">
        <Text className="text-sm text-muted-foreground">Alamat</Text>
        <Input
          value={formData.address || ""}
          onChangeText={(v) => setFormData({ ...formData, address: v })}
          editable={!isSaving}
        />
      </View>

      <View className="gap-1.5">
        <Text className="text-sm text-muted-foreground">Bio</Text>
        <Textarea
          value={formData.bio || ""}
          onChangeText={(v) => setFormData({ ...formData, bio: v })}
          placeholder="Ceritakan tentang dirimu..."
          editable={!isSaving}
        />
      </View>

      <View className="flex-row gap-2.5 pt-1">
        <Button
          variant="outline"
          onPress={onCancel}
          disabled={isSaving}
          className="flex-1"
        >
          <X size={15} color={isDark ? "#fafafa" : "#18181b"} />
          <Text className="text-sm font-medium text-foreground">Batal</Text>
        </Button>
        <Button onPress={onSave} loading={isSaving} className="flex-1">
          <Save size={15} color="#ffffff" />
          <Text className="text-sm font-medium text-white">
            {isSaving ? "Menyimpan..." : "Simpan"}
          </Text>
        </Button>
      </View>
    </View>
  );
}

export function ProfileSecurityTab({
  onOpenChangePassword,
}: {
  onOpenChangePassword: () => void;
}) {
  const { toastInfo } = useToast();
  return (
    <View className="gap-4">
      <View className="rounded-xl border border-border bg-card p-4 shadow-sm">
        <Text className="text-base font-medium text-foreground">Password</Text>
        <Text className="mt-0.5 text-sm text-muted-foreground">
          Ubah password untuk keamanan akun
        </Text>
        <Button onPress={onOpenChangePassword} className="mt-4">
          <Lock size={15} color="#ffffff" />
          <Text className="text-sm font-medium text-white">Ubah Password</Text>
        </Button>
      </View>

      <View className="rounded-xl border border-border bg-card p-4 shadow-sm">
        <View className="mb-3 flex-row items-center gap-3">
          <Shield size={22} color="#059669" />
          <View>
            <Text className="text-base font-medium text-foreground">
              Keamanan Akun
            </Text>
            <Text className="text-xs text-muted-foreground">
              Status keamanan akun Anda
            </Text>
          </View>
        </View>

        <View className="gap-3">
          <View className="flex-row items-center gap-3 rounded-lg bg-emerald-50 p-3.5 dark:bg-emerald-950/40">
            <View className="h-9 w-9 items-center justify-center rounded-full bg-emerald-600">
              <Text className="font-bold text-white">✓</Text>
            </View>
            <View className="flex-1">
              <Text className="text-sm font-medium text-foreground">
                Email Terverifikasi
              </Text>
              <Text className="text-xs text-muted-foreground">
                Email Anda sudah diverifikasi
              </Text>
            </View>
          </View>

          <View className="flex-row items-center justify-between gap-2 rounded-lg bg-gray-50 p-3.5 dark:bg-white/5">
            <View className="flex-1 flex-row items-center gap-3">
              <View className="h-9 w-9 items-center justify-center rounded-full bg-gray-300 dark:bg-white/10">
                <Text className="font-bold text-muted-foreground">!</Text>
              </View>
              <View className="flex-1">
                <Text className="text-sm font-medium text-foreground">
                  Autentikasi Dua Faktor
                </Text>
                <Text className="text-xs text-muted-foreground">
                  Tingkatkan keamanan dengan 2FA
                </Text>
              </View>
            </View>
            <Button
              variant="outline"
              size="sm"
              label="Aktifkan"
              onPress={() => toastInfo("Fitur 2FA akan segera hadir")}
            />
          </View>
        </View>
      </View>

      <View className="rounded-xl border border-red-200 bg-red-50 p-4 shadow-sm dark:border-red-900/50 dark:bg-red-950/30">
        <View className="mb-3 flex-row items-center gap-3">
          <Trash2 size={22} color="#dc2626" />
          <View className="flex-1">
            <Text className="text-base font-medium text-red-900 dark:text-red-200">
              Zona Bahaya
            </Text>
            <Text className="text-xs text-red-700 dark:text-red-200/80">
              Tindakan permanen yang tidak dapat dibatalkan
            </Text>
          </View>
        </View>
        <Button
          variant="destructive"
          onPress={() => toastInfo("Hubungi dukungan untuk menghapus akun")}
        >
          <Trash2 size={15} color="#ffffff" />
          <Text className="text-sm font-medium text-white">Hapus Akun</Text>
        </Button>
      </View>
    </View>
  );
}

export function ProfilePreferencesTab() {
  const { prefs, updatePrefs, isDark } = usePreferences();
  const mutedColor = isDark ? "#a1a1aa" : "#71717a";

  const themeOptions: { id: ThemeMode; label: string; icon: typeof Sun }[] =
    [
      { id: "system", label: "System", icon: Computer },
      { id: "light", label: "Light", icon: Sun },
      { id: "dark", label: "Dark", icon: Moon },
    ];

  return (
    <View className="gap-4">
      <View className="gap-4 rounded-xl border border-border bg-card p-4 shadow-sm">
        <Text className="text-base font-medium text-foreground">
          Pengaturan Umum
        </Text>

        <View className="gap-1.5">
          <Text className="text-sm font-medium text-foreground">Mata Uang</Text>
          <Text className="text-xs text-muted-foreground">
            Pilih mata uang default untuk rekening baru
          </Text>
          <SelectField
            title="Pilih Mata Uang"
            value={prefs.currency}
            searchable
            onValueChange={(currency) => updatePrefs({ currency })}
            options={CURRENCIES.map((c) => ({
              value: c.code,
              label: c.label,
              badge: c.symbol,
            }))}
          />
        </View>

        <View className="gap-1.5">
          <Text className="text-sm font-medium text-foreground">Bahasa</Text>
          <Text className="text-xs text-muted-foreground">
            Pilih bahasa interface
          </Text>
          <SelectField
            title="Pilih Bahasa"
            value={prefs.language}
            onValueChange={(language) =>
              updatePrefs({ language: language as "id" | "en" })
            }
            options={[
              { value: "id", label: "Indonesia", badge: "ID" },
              { value: "en", label: "English", badge: "EN" },
            ]}
          />
        </View>

        <View className="gap-1.5">
          <Text className="text-sm font-medium text-foreground">Tema</Text>
          <Text className="text-xs text-muted-foreground">
            Pilih tema tampilan
          </Text>
          <View className="flex-row gap-1 rounded-lg bg-muted p-1">
            {themeOptions.map((opt) => {
              const active = prefs.theme === opt.id;
              const Icon = opt.icon;
              return (
                <Pressable
                  key={opt.id}
                  onPress={() => updatePrefs({ theme: opt.id })}
                  className={`will-change-variable flex-1 flex-row items-center justify-center gap-1.5 rounded-md py-2 ${
                    active ? "bg-card shadow-sm" : ""
                  }`}
                >
                  <Icon
                    size={14}
                    color={
                      active
                        ? isDark
                          ? "#fafafa"
                          : "#18181b"
                        : mutedColor
                    }
                  />
                  <Text
                    className={`text-xs font-medium ${
                      active ? "text-foreground" : "text-muted-foreground"
                    }`}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      <View className="gap-4 rounded-xl border border-border bg-card p-4 shadow-sm">
        <Text className="text-base font-medium text-foreground">Notifikasi</Text>
        {(
          [
            ["email", "Email Notifikasi", "Terima notifikasi via email"],
            ["push", "Push Notifikasi", "Terima notifikasi push"],
            [
              "budgetAlert",
              "Peringatan Budget",
              "Notifikasi saat budget hampir habis",
            ],
            [
              "transactionReminder",
              "Pengingat Transaksi",
              "Ingatkan untuk catat transaksi harian",
            ],
          ] as const
        ).map(([key, title, desc]) => (
          <View
            key={key}
            className="flex-row items-center justify-between gap-3"
          >
            <View className="flex-1">
              <Text className="text-sm font-medium text-foreground">
                {title}
              </Text>
              <Text className="text-xs text-muted-foreground">{desc}</Text>
            </View>
            <Switch
              value={prefs[key]}
              onValueChange={(v) => updatePrefs({ [key]: v })}
              trackColor={{ false: "#d4d4d8", true: "#059669" }}
              thumbColor="#ffffff"
            />
          </View>
        ))}
      </View>

      <View className="gap-4 rounded-xl border border-border bg-card p-4 shadow-sm">
        <Text className="text-base font-medium text-foreground">Privasi</Text>
        <View className="flex-row items-center justify-between gap-3">
          <View className="flex-1">
            <Text className="text-sm font-medium text-foreground">
              Tampilkan Saldo
            </Text>
            <Text className="text-xs text-muted-foreground">
              Tampilkan saldo di menu Rekening secara default
            </Text>
          </View>
          <Switch
            value={prefs.showBalance}
            onValueChange={(v) => updatePrefs({ showBalance: v })}
            trackColor={{ false: "#d4d4d8", true: "#059669" }}
            thumbColor="#ffffff"
          />
        </View>
        <View className="flex-row items-center justify-between gap-3">
          <View className="flex-1">
            <Text className="text-sm font-medium text-foreground">
              Profil Publik
            </Text>
            <Text className="text-xs text-muted-foreground">
              Izinkan orang lain melihat profil Anda
            </Text>
          </View>
          <Switch
            value={prefs.profilePublic}
            onValueChange={(v) => updatePrefs({ profilePublic: v })}
            trackColor={{ false: "#d4d4d8", true: "#059669" }}
            thumbColor="#ffffff"
          />
        </View>
      </View>
    </View>
  );
}

export function ChangePasswordModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { isDark } = usePreferences();
  const { toastError, toastSuccess } = useToast();
  const changePwd = useChangePassword();

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [show, setShow] = useState(false);

  const reset = () => {
    setOldPassword("");
    setNewPassword("");
    setConfirmPassword("");
    onClose();
  };

  const handleSubmit = async () => {
    if (changePwd.isPending) return;
    if (!oldPassword || !newPassword || !confirmPassword) {
      toastError("Semua field password wajib diisi");
      return;
    }
    if (newPassword !== confirmPassword) {
      toastError("Konfirmasi password tidak sesuai");
      return;
    }
    if (newPassword.length < 6) {
      toastError("Password baru minimal 6 karakter");
      return;
    }
    try {
      await changePwd.mutateAsync({
        old_password: oldPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      toastSuccess("Password berhasil diperbarui");
      reset();
    } catch (e) {
      toastError(getErrorMessage(e, "Gagal mengubah password."));
    }
  };

  const mutedColor = isDark ? "#a1a1aa" : "#71717a";

  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!changePwd.isPending) reset();
      }}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1 items-center justify-center bg-black/50 px-5"
      >
        <View className="w-full max-w-md rounded-xl border border-border bg-card p-5 shadow-xl">
          <View className="mb-4 flex-row items-center justify-between">
            <Text className="text-lg font-semibold text-foreground">
              Ubah Password
            </Text>
            <Pressable
              hitSlop={8}
              disabled={changePwd.isPending}
              onPress={reset}
              className="p-1"
            >
              <X size={18} color={mutedColor} />
            </Pressable>
          </View>

          <View className="gap-3.5">
            <View className="gap-1.5">
              <Text className="text-xs text-muted-foreground">
                Password Lama
              </Text>
              <Input
                value={oldPassword}
                onChangeText={setOldPassword}
                secureTextEntry={!show}
                autoCapitalize="none"
                placeholder="Masukkan password lama"
                editable={!changePwd.isPending}
              />
            </View>
            <View className="gap-1.5">
              <Text className="text-xs text-muted-foreground">
                Password Baru
              </Text>
              <Input
                value={newPassword}
                onChangeText={setNewPassword}
                secureTextEntry={!show}
                autoCapitalize="none"
                placeholder="Minimal 6 karakter"
                editable={!changePwd.isPending}
              />
            </View>
            <View className="gap-1.5">
              <Text className="text-xs text-muted-foreground">
                Konfirmasi Password Baru
              </Text>
              <Input
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!show}
                autoCapitalize="none"
                placeholder="Ulangi password baru"
                editable={!changePwd.isPending}
              />
            </View>

            <Pressable
              onPress={() => setShow(!show)}
              className="flex-row items-center gap-2 self-start py-1"
            >
              {show ? (
                <EyeOff size={15} color={mutedColor} />
              ) : (
                <Eye size={15} color={mutedColor} />
              )}
              <Text className="text-xs text-muted-foreground">
                {show ? "Sembunyikan password" : "Tampilkan password"}
              </Text>
            </Pressable>

            <View className="flex-row gap-2.5 pt-2">
              <Button
                variant="outline"
                label="Batal"
                onPress={reset}
                disabled={changePwd.isPending}
                className="flex-1"
              />
              <Button
                label="Simpan"
                onPress={() => void handleSubmit()}
                loading={changePwd.isPending}
                className="flex-1"
              />
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
