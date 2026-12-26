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
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { X } from "lucide-react-native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { allCategoryIcons } from "@/lib/categoryIcons";
import { useCreateCategory } from "@/hooks/useCategoriesQuery";
import { useToast } from "@/providers/ToastProvider";
import { usePreferences } from "@/providers/PreferencesProvider";
import { getErrorMessage } from "@/lib/api";
import type { Scope } from "@/types/account";
import type { Category } from "@/types/category";
import type { TransactionType } from "@/types/transaction";

const PRESET_COLORS = [
  "#10B981",
  "#EF4444",
  "#3B82F6",
  "#F59E0B",
  "#8B5CF6",
  "#EC4899",
  "#14B8A6",
  "#F97316",
  "#6366F1",
  "#6B7280",
];

type AddCategoryModalProps = {
  open: boolean;
  onClose: () => void;
  onCreated: (category: Category) => void;
  defaultType?: TransactionType;
  scope?: Scope;
  groupId?: string | null;
};

function AddCategoryForm({
  onClose,
  onCreated,
  defaultType = "expense",
  scope = "personal",
  groupId = null,
}: Omit<AddCategoryModalProps, "open">) {
  const insets = useSafeAreaInsets();
  const { isDark } = usePreferences();
  const { toastError, toastSuccess } = useToast();
  const createCategory = useCreateCategory();

  const [name, setName] = useState("");
  const [type, setType] = useState<TransactionType>(defaultType);
  const [color, setColor] = useState("#10B981");
  const [icon, setIcon] = useState("Circle");

  const handleSubmit = async () => {
    if (createCategory.isPending) return;
    if (!name.trim()) {
      toastError("Nama kategori wajib diisi");
      return;
    }
    if (scope === "group" && !groupId) {
      toastError("Group tidak ditemukan");
      return;
    }
    try {
      const created = await createCategory.mutateAsync({
        name: name.trim(),
        type,
        color,
        icon,
        ...(scope === "group" && groupId ? { group_id: groupId } : {}),
      });
      toastSuccess("Kategori berhasil dibuat");
      onCreated(created);
      onClose();
    } catch (e) {
      toastError(getErrorMessage(e, "Gagal membuat kategori."));
    }
  };

  return (
    <View
      style={{ paddingBottom: Math.max(insets.bottom, 16) }}
      className="max-h-[90%] rounded-t-2xl border-t border-border bg-card"
    >
      <View className="flex-row items-center justify-between border-b border-border px-5 py-4">
        <View>
          <Text className="text-base font-semibold text-foreground">
            Buat kategori baru
          </Text>
          <Text className="mt-0.5 text-xs text-muted-foreground">
            Tambahkan kategori baru untuk transaksi kamu.
          </Text>
        </View>
        <Pressable
          hitSlop={8}
          disabled={createCategory.isPending}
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
        <View className="flex-row items-center gap-3 rounded-lg border border-border bg-muted/30 p-3">
          <CategoryIcon iconName={icon} color={color} size={20} />
          <View>
            <Text className="text-sm font-medium text-foreground">
              {name.trim() || "Nama kategori"}
            </Text>
            <Text className="text-xs text-muted-foreground">
              {type === "income" ? "Pemasukan" : "Pengeluaran"}
            </Text>
          </View>
        </View>

        <View className="gap-2">
          <Text className="text-sm font-medium text-foreground">
            Jenis Kategori
          </Text>
          <View className="flex-row gap-1 rounded-lg bg-muted p-1">
            {(["expense", "income"] as const).map((t) => (
              <Pressable
                key={t}
                onPress={() => setType(t)}
                className={`will-change-variable flex-1 items-center rounded-md py-2 ${
                  type === t ? "bg-card shadow-sm" : ""
                }`}
              >
                <Text
                  className={`text-xs font-medium ${
                    type === t ? "text-foreground" : "text-muted-foreground"
                  }`}
                >
                  {t === "expense" ? "Pengeluaran" : "Pemasukan"}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View className="gap-2">
          <Text className="text-sm font-medium text-foreground">
            Nama kategori
          </Text>
          <Input
            value={name}
            onChangeText={setName}
            placeholder="Contoh: Kopi & Snack"
            editable={!createCategory.isPending}
          />
        </View>

        <View className="gap-2">
          <Text className="text-sm font-medium text-foreground">Warna</Text>
          <View className="flex-row flex-wrap gap-2">
            {PRESET_COLORS.map((hex) => (
              <Pressable
                key={hex}
                onPress={() => setColor(hex)}
                style={{ backgroundColor: hex }}
                className={`h-8 w-8 rounded-full border-2 ${
                  color.toUpperCase() === hex
                    ? "border-foreground scale-110"
                    : "border-transparent"
                }`}
              />
            ))}
          </View>
        </View>

        <View className="gap-2">
          <Text className="text-sm font-medium text-foreground">
            Pilih icon
          </Text>
          <View className="flex-row flex-wrap -mx-1">
            {allCategoryIcons.map((item) => {
              const selected = icon === item.name;
              return (
                <View key={item.name} className="w-1/6 p-1">
                  <Pressable
                    onPress={() => setIcon(item.name)}
                    className={`items-center justify-center rounded-lg border py-2.5 ${
                      selected
                        ? "border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50"
                        : "border-border bg-background"
                    }`}
                  >
                    <CategoryIcon
                      iconName={item.name}
                      color={selected ? color : undefined}
                      size={18}
                      showBackground={false}
                    />
                  </Pressable>
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>

      <View className="flex-row gap-2.5 border-t border-border px-5 pt-3">
        <Button
          variant="outline"
          label="Batal"
          onPress={onClose}
          disabled={createCategory.isPending}
          className="flex-1"
        />
        <Button
          label="Simpan"
          onPress={() => void handleSubmit()}
          loading={createCategory.isPending}
          className="flex-1"
        />
      </View>
    </View>
  );
}

export function AddCategoryModal(props: AddCategoryModalProps) {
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
        {props.open && (
          <AddCategoryForm key={props.defaultType ?? "expense"} {...props} />
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
}
