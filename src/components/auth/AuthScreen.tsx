import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import * as Browser from "expo-web-browser";
import * as Crypto from "expo-crypto";
import {
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MailWarning,
  Send,
  User,
  X,
} from "lucide-react-native";
import { api, base, Failure, getErrorMessage } from "@/lib/api";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/providers/ToastProvider";
import { usePreferences } from "@/providers/PreferencesProvider";

const TURNSTILE_URL = process.env.EXPO_PUBLIC_TURNSTILE_URL;

type AuthMode =
  | "login"
  | "register"
  | "google/complete"
  | "verify-email"
  | "reset-password";

export function AuthScreen({
  onAuthenticated,
  initialError = "",
}: {
  onAuthenticated: () => Promise<unknown>;
  initialError?: string;
}) {
  const { isDark } = usePreferences();
  const { toastError, toastSuccess } = useToast();

  const [mode, setMode] = useState<AuthMode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [tokenInput, setTokenInput] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  const [isBusy, setIsBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState(initialError);
  const [unverifiedEmail, setUnverifiedEmail] = useState("");
  const [isResending, setIsResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileAttempt, setTurnstileAttempt] = useState(0);

  // Modals matching web DialogForgetPwd & DialogRegister
  const [showForgetModal, setShowForgetModal] = useState(false);
  const [forgetEmail, setForgetEmail] = useState("");
  const [isSendingForget, setIsSendingForget] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState("");

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const iconColor = isDark ? "#71717a" : "#9ca3af";
  const isLogin = mode === "login";
  const isRegister = mode === "register";
  const isGoogleSetup = mode === "google/complete";
  const isVerify = mode === "verify-email";
  const isReset = mode === "reset-password";

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setErrorMessage("");
    setUnverifiedEmail("");
    setTurnstileToken("");
    setPassword("");
    setConfirmPassword("");
    setTokenInput("");
  };

  const handleResendVerification = async () => {
    if (!unverifiedEmail || isResending || resendCooldown > 0) return;
    setIsResending(true);
    try {
      const res = await api<{ message?: string }>(
        "auth/resend-verification",
        "POST",
        { email: unverifiedEmail },
      );
      setResendCooldown(60);
      toastSuccess(
        res?.message || "Tautan verifikasi baru telah dikirim ke email Anda.",
      );
    } catch (e) {
      toastError(getErrorMessage(e, "Gagal mengirim ulang email verifikasi."));
    } finally {
      setIsResending(false);
    }
  };

  const handleForgotSubmit = async () => {
    if (!forgetEmail.trim() || isSendingForget) return;
    setIsSendingForget(true);
    try {
      const res = await api<{ message?: string }>(
        "auth/forgot-password",
        "POST",
        { email: forgetEmail.trim() },
      );
      toastSuccess(
        res?.message || "Tautan atur ulang password telah dikirim ke email Anda.",
      );
      setShowForgetModal(false);
      setForgetEmail("");
    } catch (e) {
      toastError(getErrorMessage(e, "Gagal mengirim tautan reset password."));
    } finally {
      setIsSendingForget(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (isBusy) return;
    setIsBusy(true);
    setErrorMessage("");
    try {
      if (!__DEV__ && !base.startsWith("https://")) {
        throw new Error("URL API HTTPS diperlukan.");
      }
      const verifier = (Crypto.randomUUID() + Crypto.randomUUID()).replace(
        /-/g,
        "",
      );
      const challenge = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        verifier,
      );
      const callback = "natakas://oauth";
      const result = await Browser.openAuthSessionAsync(
        `${base}/auth/google/mobile?remember=${!!remember}&challenge=${challenge}`,
        callback,
      );
      if (result.type !== "success") return;
      const url = new URL(result.url);
      const ticket = url.searchParams.get("ticket");
      if (url.protocol !== "natakas:" || url.hostname !== "oauth" || !ticket) {
        throw new Error("Login Google dibatalkan.");
      }
      const response = await api<{ needs_setup?: boolean }>(
        "auth/google/mobile",
        "POST",
        { ticket, verifier },
      );
      if (response.needs_setup) {
        const info = await api<{ name?: string; email?: string }>(
          "auth/google/setup",
        );
        switchMode("google/complete");
        setName(info.name ?? "");
        setEmail(info.email ?? "");
      } else {
        await onAuthenticated();
      }
    } catch (e) {
      const msg = getErrorMessage(e, "Gagal masuk dengan Google.");
      setErrorMessage(msg);
      toastError(msg);
    } finally {
      setIsBusy(false);
    }
  };

  const handleSubmit = async () => {
    if (isBusy) return;
    setErrorMessage("");
    setUnverifiedEmail("");

    if (isRegister || isReset || isGoogleSetup) {
      if (password !== confirmPassword) {
        setErrorMessage("Password dan konfirmasi password tidak sesuai");
        return;
      }
      if (password.length < 6) {
        setErrorMessage("Password minimal 6 karakter");
        return;
      }
    }

    if ((isLogin || isRegister) && TURNSTILE_URL && !turnstileToken) {
      toastError("Selesaikan verifikasi keamanan terlebih dahulu");
      return;
    }

    setIsBusy(true);
    try {
      const cleanToken = tokenInput.trim().split("token=").pop()?.split("&")[0];

      if (isLogin) {
        const body: Record<string, unknown> = {
          email: email.trim(),
          password,
          remember_me: remember,
          ...(turnstileToken ? { turnstile_token: turnstileToken } : {}),
        };
        setTurnstileToken("");
        setTurnstileAttempt((n) => n + 1);
        await api("auth/login", "POST", body);
        await onAuthenticated();
        return;
      }

      if (isRegister) {
        const body: Record<string, unknown> = {
          name: name.trim(),
          email: email.trim(),
          password,
          confirm_password: confirmPassword,
          confirmPassword,
          ...(turnstileToken ? { turnstile_token: turnstileToken } : {}),
        };
        setTurnstileToken("");
        setTurnstileAttempt((n) => n + 1);
        await api("auth/register", "POST", body);
        setRegisteredEmail(email.trim());
        switchMode("login");
        return;
      }

      if (isGoogleSetup) {
        await api("auth/google/complete", "POST", {
          name: name.trim(),
          password,
          confirm_password: confirmPassword,
        });
        await onAuthenticated();
        return;
      }

      if (isVerify) {
        const res = await api<{ message?: string }>(
          "auth/verify-email",
          "POST",
          { token: cleanToken },
        );
        toastSuccess(res?.message || "Email berhasil diverifikasi.");
        switchMode("login");
        return;
      }

      if (isReset) {
        const res = await api<{ message?: string }>(
          "auth/reset-password",
          "POST",
          {
            token: cleanToken,
            new_password: password,
            confirm_password: confirmPassword,
          },
        );
        toastSuccess(res?.message || "Password berhasil diatur ulang.");
        switchMode("login");
      }
    } catch (e) {
      if (
        isLogin &&
        e instanceof Failure &&
        e.status === 403 &&
        (e.code === "EMAIL_NOT_VERIFIED" ||
          e.message.toLowerCase().includes("belum diverifikasi"))
      ) {
        setUnverifiedEmail(email.trim());
      }
      const msg = getErrorMessage(
        e,
        isLogin
          ? "Gagal masuk. Periksa kembali email dan password Anda."
          : "Permintaan gagal. Silakan coba lagi.",
      );
      setErrorMessage(msg);
      toastError(msg);
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white dark:bg-zinc-950">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="flex-grow justify-center px-5 py-8"
        >
          <View className="mx-auto w-full max-w-md">
            {/* Brand Header */}
            <View className="mb-6 flex-row items-center gap-2.5">
              <Image
                source={require("../../../assets/natakas.png")}
                style={{ width: 38, height: 38 }}
                resizeMode="contain"
              />
              <Text className="text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
                Natakas
              </Text>
            </View>

            {/* Intro Text matching web IntroText.tsx */}
            <View className="mb-6">
              <Text className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
                {isLogin
                  ? "Selamat Datang Kembali!"
                  : isRegister
                    ? "Buat Akun Natakas"
                    : isGoogleSetup
                      ? "Lengkapi Profil Google"
                      : isVerify
                        ? "Verifikasi Email"
                        : "Atur Ulang Password"}
              </Text>
              <Text className="mt-1.5 text-sm text-gray-600 dark:text-zinc-400">
                {isLogin
                  ? "Masuk untuk melanjutkan mengelola keuanganmu."
                  : isRegister
                    ? "Mulai kelola keuangan pribadi dan grup dengan lebih mudah."
                    : "Masukkan detail berikut untuk melanjutkan."}
              </Text>
            </View>

            {/* Unverified Email Banner (exact match with Login.tsx) */}
            {isLogin && unverifiedEmail ? (
              <View className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-3.5 dark:border-amber-700/60 dark:bg-amber-950/40">
                <View className="flex-row items-start gap-2.5">
                  <MailWarning
                    size={20}
                    color={isDark ? "#fbbf24" : "#d97706"}
                  />
                  <View className="flex-1">
                    <Text className="text-sm font-medium text-amber-900 dark:text-amber-200">
                      Email belum diverifikasi
                    </Text>
                    <Text className="mt-0.5 text-xs text-amber-800 dark:text-amber-300/90">
                      Silakan cek kotak masuk atau folder spam pada{" "}
                      <Text className="font-semibold">{unverifiedEmail}</Text>.
                    </Text>
                    <Pressable
                      disabled={isResending || resendCooldown > 0}
                      onPress={() => void handleResendVerification()}
                      className="mt-2.5 flex-row items-center gap-1.5 self-start rounded-md bg-amber-600 px-3 py-1.5 active:bg-amber-700"
                    >
                      {isResending ? (
                        <ActivityIndicator size="small" color="#ffffff" />
                      ) : (
                        <Send size={13} color="#ffffff" />
                      )}
                      <Text className="text-xs font-medium text-white">
                        {isResending
                          ? "Mengirim..."
                          : resendCooldown > 0
                            ? `Kirim ulang dalam ${resendCooldown} detik`
                            : "Kirim Ulang Email Verifikasi"}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            ) : null}

            {/* Form Fields */}
            <View className="gap-4">
              {(isRegister || isGoogleSetup) && (
                <View className="gap-1.5">
                  <Text className="text-sm text-gray-700 dark:text-zinc-200">
                    Nama Pengguna
                  </Text>
                  <View className="relative justify-center">
                    <View className="absolute left-3 z-10">
                      <User size={18} color={iconColor} />
                    </View>
                    <Input
                      value={name}
                      onChangeText={setName}
                      placeholder="Masukkan nama pengguna"
                      editable={!isBusy}
                      className="h-12 pl-10"
                    />
                  </View>
                </View>
              )}

              {isGoogleSetup ? (
                <Text className="text-xs text-muted-foreground">{email}</Text>
              ) : isVerify || isReset ? (
                <View className="gap-1.5">
                  <Text className="text-sm text-gray-700 dark:text-zinc-200">
                    Token atau Tautan dari Email
                  </Text>
                  <Input
                    value={tokenInput}
                    onChangeText={setTokenInput}
                    placeholder="Tempel token dari email..."
                    autoCapitalize="none"
                    editable={!isBusy}
                    className="h-12"
                  />
                </View>
              ) : (
                <View className="gap-1.5">
                  <Text className="text-sm text-gray-700 dark:text-zinc-200">
                    Email
                  </Text>
                  <View className="relative justify-center">
                    <View className="absolute left-3 z-10">
                      <Mail size={18} color={iconColor} />
                    </View>
                    <Input
                      value={email}
                      onChangeText={setEmail}
                      placeholder="nama@email.com"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoComplete="email"
                      editable={!isBusy}
                      className="h-12 pl-10"
                    />
                  </View>
                </View>
              )}

              {(isLogin || isRegister || isReset || isGoogleSetup) && (
                <View className="gap-1.5">
                  <Text className="text-sm text-gray-700 dark:text-zinc-200">
                    {isReset ? "Password Baru" : "Password"}
                  </Text>
                  <View className="relative justify-center">
                    <View className="absolute left-3 z-10">
                      <Lock size={18} color={iconColor} />
                    </View>
                    <Input
                      value={password}
                      onChangeText={setPassword}
                      placeholder="Masukkan password"
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                      editable={!isBusy}
                      className="h-12 pl-10 pr-12"
                    />
                    <Pressable
                      hitSlop={8}
                      onPress={() => setShowPassword(!showPassword)}
                      disabled={isBusy}
                      className="absolute right-3 z-10"
                    >
                      {showPassword ? (
                        <EyeOff size={18} color={iconColor} />
                      ) : (
                        <Eye size={18} color={iconColor} />
                      )}
                    </Pressable>
                  </View>
                </View>
              )}

              {(isRegister || isReset || isGoogleSetup) && (
                <View className="gap-1.5">
                  <Text className="text-sm text-gray-700 dark:text-zinc-200">
                    Konfirmasi Password
                  </Text>
                  <View className="relative justify-center">
                    <View className="absolute left-3 z-10">
                      <Lock size={18} color={iconColor} />
                    </View>
                    <Input
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      placeholder="Konfirmasi password"
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                      editable={!isBusy}
                      className="h-12 pl-10"
                    />
                  </View>
                </View>
              )}

              {errorMessage ? (
                <Text className="text-sm font-medium text-red-500">
                  {errorMessage}
                </Text>
              ) : null}

              {isLogin && (
                <View className="flex-row items-center justify-between">
                  <Pressable
                    onPress={() => setRemember(!remember)}
                    disabled={isBusy}
                    className="flex-row items-center gap-2"
                  >
                    <View
                      className={`h-4 w-4 items-center justify-center rounded border ${
                        remember
                          ? "border-emerald-600 bg-emerald-600"
                          : "border-gray-300 bg-white dark:border-zinc-600 dark:bg-zinc-900"
                      }`}
                    >
                      {remember && <Check size={12} color="#ffffff" />}
                    </View>
                    <Text className="text-sm text-gray-600 dark:text-zinc-400">
                      Ingat saya
                    </Text>
                  </Pressable>

                  <Pressable
                    disabled={isBusy}
                    onPress={() => {
                      setForgetEmail(email);
                      setShowForgetModal(true);
                    }}
                  >
                    <Text className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
                      Lupa password?
                    </Text>
                  </Pressable>
                </View>
              )}

              {(isLogin || isRegister) && Boolean(TURNSTILE_URL) && (
                <View className="h-20 overflow-hidden rounded-lg">
                  <WebView
                    key={mode + turnstileAttempt}
                    source={{
                      uri: `${TURNSTILE_URL}?action=${isRegister ? "signup" : "login"}`,
                    }}
                    scrollEnabled={false}
                    onMessage={(e) => {
                      if (e.nativeEvent.url.startsWith(`${TURNSTILE_URL}?`)) {
                        setTurnstileToken(e.nativeEvent.data);
                      }
                    }}
                    onError={() =>
                      setErrorMessage("Verifikasi tidak dapat dimuat.")
                    }
                  />
                </View>
              )}

              <Button
                label={
                  isBusy
                    ? isLogin
                      ? "Memproses..."
                      : "Menyimpan..."
                    : isLogin
                      ? "Masuk"
                      : isRegister
                        ? "Daftar"
                        : isGoogleSetup
                          ? "Simpan Profil"
                          : isVerify
                            ? "Verifikasi Email"
                            : "Atur Ulang Password"
                }
                onPress={() => void handleSubmit()}
                loading={isBusy}
                disabled={
                  Boolean(TURNSTILE_URL) &&
                  (isLogin || isRegister) &&
                  !turnstileToken
                }
                className="h-12"
              />
            </View>

            {/* Divider & Social Login */}
            {(isLogin || isRegister) && (
              <>
                <View className="my-6 flex-row items-center gap-3">
                  <View className="h-px flex-1 bg-border" />
                  <Text className="text-xs text-muted-foreground">
                    Atau lanjutkan dengan
                  </Text>
                  <View className="h-px flex-1 bg-border" />
                </View>

                <Button
                  variant="outline"
                  label="Lanjutkan dengan Google"
                  onPress={() => void handleGoogleLogin()}
                  disabled={isBusy}
                  className="h-12"
                />

                {/* Auth Toggle */}
                <View className="mt-6 flex-row items-center justify-center gap-1">
                  <Text className="text-sm text-gray-600 dark:text-zinc-400">
                    {isLogin ? "Belum punya akun?" : "Sudah punya akun?"}
                  </Text>
                  <Pressable
                    onPress={() => switchMode(isLogin ? "register" : "login")}
                  >
                    <Text className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                      {isLogin ? "Daftar sekarang" : "Masuk"}
                    </Text>
                  </Pressable>
                </View>

                {isLogin && (
                  <View className="mt-4 flex-row flex-wrap items-center justify-center gap-x-4 gap-y-1">
                    <Pressable onPress={() => switchMode("verify-email")}>
                      <Text className="text-xs text-muted-foreground">
                        Verifikasi Token
                      </Text>
                    </Pressable>
                    <Pressable onPress={() => switchMode("reset-password")}>
                      <Text className="text-xs text-muted-foreground">
                        Reset via Token
                      </Text>
                    </Pressable>
                  </View>
                )}
              </>
            )}

            {!isLogin && !isRegister && (
              <Button
                variant="outline"
                label="Kembali ke halaman masuk"
                onPress={() => switchMode("login")}
                className="mt-5"
              />
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Forgot Password Dialog */}
      <Modal
        visible={showForgetModal}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!isSendingForget) setShowForgetModal(false);
        }}
      >
        <Pressable
          className="flex-1 items-center justify-center bg-black/50 px-5"
          onPress={() => {
            if (!isSendingForget) setShowForgetModal(false);
          }}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-xl border border-border bg-card p-5 shadow-xl"
          >
            <View className="flex-row items-center justify-between">
              <Text className="text-base font-semibold text-foreground">
                Lupa Password
              </Text>
              <Pressable
                hitSlop={8}
                onPress={() => setShowForgetModal(false)}
                disabled={isSendingForget}
              >
                <X size={18} color={iconColor} />
              </Pressable>
            </View>
            <Text className="mt-1.5 text-xs text-muted-foreground">
              Masukkan email akun Anda untuk menerima tautan atur ulang
              password.
            </Text>
            <View className="mt-4">
              <Input
                value={forgetEmail}
                onChangeText={setForgetEmail}
                placeholder="nama@email.com"
                keyboardType="email-address"
                autoCapitalize="none"
                editable={!isSendingForget}
              />
            </View>
            <View className="mt-4 flex-row gap-2">
              <Button
                variant="outline"
                label="Batal"
                onPress={() => setShowForgetModal(false)}
                disabled={isSendingForget}
                className="flex-1"
              />
              <Button
                label="Kirim"
                onPress={() => void handleForgotSubmit()}
                loading={isSendingForget}
                className="flex-1"
              />
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Registration Success Dialog */}
      <Modal
        visible={Boolean(registeredEmail)}
        transparent
        animationType="fade"
        onRequestClose={() => setRegisteredEmail("")}
      >
        <Pressable
          className="flex-1 items-center justify-center bg-black/50 px-5"
          onPress={() => setRegisteredEmail("")}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-xl border border-border bg-card p-5 shadow-xl"
          >
            <Text className="text-base font-semibold text-foreground">
              Pendaftaran Berhasil!
            </Text>
            <Text className="mt-2 text-sm text-muted-foreground">
              Kami telah mengirimkan tautan verifikasi ke{" "}
              <Text className="font-semibold text-foreground">
                {registeredEmail}
              </Text>
              . Silakan periksa email Anda sebelum masuk.
            </Text>
            <Button
              label="Mengerti"
              onPress={() => setRegisteredEmail("")}
              className="mt-5"
            />
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}
