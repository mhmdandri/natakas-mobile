import "../global.css";
import { ActivityIndicator, Image, View } from "react-native";
import { Stack } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { QueryProvider } from "@/providers/QueryProvider";
import { PreferencesProvider } from "@/providers/PreferencesProvider";
import { ToastProvider } from "@/providers/ToastProvider";
import { AuthProvider, useAuth } from "@/providers/AuthProvider";
import { ModalProvider } from "@/providers/ModalProvider";
import { BuddyProvider } from "@/providers/BuddyProvider";
import { AssistantProvider } from "@/providers/AssistantProvider";
import { AuthScreen } from "@/components/auth/AuthScreen";

function AuthenticatedShell() {
  const { user, isLoading, bootError, identify } = useAuth();
  const uid = user?.data?.id ?? "guest";

  return (
    <PreferencesProvider key={`prefs-${uid}`} uid={uid}>
      <ToastProvider>
        <BuddyProvider>
          <AssistantProvider key={`assistant-${uid}`} uid={uid}>
            <ModalProvider>
              {isLoading ? (
                <View className="flex-1 items-center justify-center gap-4 bg-background">
                  <Image
                    source={require("../../assets/natakas.png")}
                    style={{ width: 56, height: 56 }}
                    resizeMode="contain"
                  />
                  <ActivityIndicator size="small" color="#059669" />
                </View>
              ) : !user ? (
                <AuthScreen
                  onAuthenticated={identify}
                  initialError={bootError}
                />
              ) : (
                <Stack screenOptions={{ headerShown: false }}>
                  <Stack.Screen name="(tabs)" />
                  <Stack.Screen name="groups/[id]" />
                  <Stack.Screen name="notifications" />
                  <Stack.Screen name="profile" />
                </Stack>
              )}
            </ModalProvider>
          </AssistantProvider>
        </BuddyProvider>
      </ToastProvider>
    </PreferencesProvider>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryProvider>
          <AuthProvider>
            <AuthenticatedShell />
          </AuthProvider>
        </QueryProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
