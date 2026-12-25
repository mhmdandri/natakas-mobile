import { Modal, Pressable, Text, View } from "react-native";
import { Button } from "./Button";

type DialogDeleteProps = {
  open: boolean;
  title?: string;
  description?: string;
  confirmLabel?: string;
  onClose: () => void;
  onDelete: () => void;
  isLoading?: boolean;
};

export function DialogDelete({
  open,
  title = "Hapus data?",
  description = "Apakah Anda yakin ingin menghapus data ini? Tindakan ini tidak dapat dibatalkan.",
  confirmLabel = "Hapus",
  onClose,
  onDelete,
  isLoading = false,
}: DialogDeleteProps) {
  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!isLoading) onClose();
      }}
    >
      <Pressable
        className="flex-1 items-center justify-center bg-black/50 px-5"
        onPress={() => {
          if (!isLoading) onClose();
        }}
      >
        <Pressable
          onPress={(e) => e.stopPropagation()}
          className="w-full max-w-sm rounded-xl border border-border bg-card p-5 shadow-xl"
        >
          <Text className="text-base font-semibold text-foreground">
            {title}
          </Text>
          <Text className="mt-2 text-sm leading-5 text-muted-foreground">
            {description}
          </Text>
          <View className="mt-5 flex-row justify-end gap-2.5">
            <Button
              variant="outline"
              label="Batal"
              onPress={onClose}
              disabled={isLoading}
              className="flex-1"
            />
            <Button
              variant="destructive"
              label={confirmLabel}
              onPress={onDelete}
              loading={isLoading}
              className="flex-1"
            />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
