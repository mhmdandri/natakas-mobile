import { useState } from "react";
import { ScrollView, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { TopNavbar } from "@/components/layout/TopNavbar";
import {
  ChangePasswordModal,
  ProfileHeaderCard,
  ProfileInfoTab,
  ProfilePreferencesTab,
  ProfileSecurityTab,
  ProfileTabs,
  type ProfileTab,
} from "@/components/profile/ProfileComponents";
import { ProfileBuddyTab } from "@/components/profile/ProfileBuddyTab";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAuth } from "@/providers/AuthProvider";
import { useToast } from "@/providers/ToastProvider";
import {
  useDeleteAvatar,
  useUpdateProfile,
  useUploadAvatar,
} from "@/hooks/useProfileMutations";
import { getErrorMessage } from "@/lib/api";
import type { AuthMeResponse } from "@/types/auth";
import type { ProfileUpdatePayload } from "@/types/profile";

function buildInitialForm(user: AuthMeResponse | null): ProfileUpdatePayload {
  return {
    first_name: user?.userProfile.firstName || user?.data.name || "",
    last_name: user?.userProfile.lastName || "",
    phone: user?.userProfile.phone || "",
    address: user?.userProfile.address || "",
    bio: user?.userProfile.bio || "",
  };
}

export default function ProfileScreen() {
  const { edit } = useLocalSearchParams<{ edit?: string }>();
  const { user, isLoading } = useAuth();
  const { toastError, toastSuccess } = useToast();

  const updateProfile = useUpdateProfile();
  const uploadAvatar = useUploadAvatar();
  const deleteAvatar = useDeleteAvatar();

  const [activeTab, setActiveTab] = useState<ProfileTab>("profile");
  const [isEditingProfile, setIsEditingProfile] = useState(edit === "true");
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [formData, setFormData] = useState<ProfileUpdatePayload>(() =>
    buildInitialForm(user),
  );

  const handleStartEdit = () => {
    setFormData(buildInitialForm(user));
    setActiveTab("profile");
    setIsEditingProfile(true);
  };

  const handleSaveProfile = async () => {
    if (updateProfile.isPending) return;
    if (!formData.first_name?.trim()) {
      toastError("Nama depan wajib diisi");
      return;
    }
    try {
      await updateProfile.mutateAsync(formData);
      setIsEditingProfile(false);
      toastSuccess("Profil berhasil diperbarui");
    } catch (e) {
      toastError(getErrorMessage(e, "Gagal menyimpan perubahan profil."));
    }
  };

  const handleCancelEdit = () => {
    setFormData(buildInitialForm(user));
    setIsEditingProfile(false);
  };

  const handlePickAvatar = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (result.canceled || !result.assets[0]) return;
      const picked = result.assets[0];
      const body = new FormData();
      body.append("avatar", {
        uri: picked.uri,
        name: picked.fileName || "avatar.jpg",
        type: picked.mimeType || "image/jpeg",
      } as unknown as Blob);
      await uploadAvatar.mutateAsync(body);
      toastSuccess("Avatar berhasil diunggah");
    } catch (e) {
      toastError(getErrorMessage(e, "Gagal mengunggah foto profil."));
    }
  };

  const handleDeleteAvatar = async () => {
    if (deleteAvatar.isPending) return;
    try {
      await deleteAvatar.mutateAsync();
      toastSuccess("Foto profil berhasil dihapus");
    } catch (e) {
      toastError(getErrorMessage(e, "Gagal menghapus foto profil."));
    }
  };

  return (
    <View className="flex-1 bg-background">
      <TopNavbar
        showBack
        title="Profil Saya"
        description="Kelola informasi profil dan pengaturan akunmu"
      />

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="p-4 pb-16"
      >
        {isLoading || !user ? (
          <View className="gap-4">
            <Skeleton className="h-64 w-full rounded-xl" />
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-56 w-full rounded-xl" />
          </View>
        ) : (
          <>
            <ProfileHeaderCard
              userData={user}
              isEditingProfile={isEditingProfile}
              onEdit={handleStartEdit}
              onPickAvatar={() => void handlePickAvatar()}
              onDeleteAvatar={() => void handleDeleteAvatar()}
              isUploadingAvatar={uploadAvatar.isPending}
              isDeletingAvatar={deleteAvatar.isPending}
            />

            <ProfileTabs activeTab={activeTab} onChangeTab={setActiveTab} />

            {activeTab === "profile" && (
              <ProfileInfoTab
                isEditing={isEditingProfile}
                userData={user}
                formData={formData}
                setFormData={setFormData}
                onSave={() => void handleSaveProfile()}
                onCancel={handleCancelEdit}
                isSaving={updateProfile.isPending}
              />
            )}

            {activeTab === "security" && (
              <ProfileSecurityTab
                onOpenChangePassword={() => setShowChangePassword(true)}
              />
            )}

            {activeTab === "preferences" && <ProfilePreferencesTab />}

            {activeTab === "buddy" && <ProfileBuddyTab />}
          </>
        )}
      </ScrollView>

      <ChangePasswordModal
        open={showChangePassword}
        onClose={() => setShowChangePassword(false)}
      />
    </View>
  );
}
