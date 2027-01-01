import { View } from "react-native";
import { TopNavbar } from "@/components/layout/TopNavbar";
import { NataAssistantChat } from "@/components/assistant/NataAssistantChat";

export default function AssistantScreen() {
  return (
    <View className="flex-1 bg-background">
      <TopNavbar
        title="Nata AI"
        description="Tanya arus kas atau buat draf transaksi bareng Nata"
      />
      <View className="flex-1 p-3">
        <View className="flex-1 overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <NataAssistantChat />
        </View>
      </View>
    </View>
  );
}
