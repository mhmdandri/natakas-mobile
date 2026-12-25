import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react-native";

type ToastKind = "success" | "error" | "info";

type ToastRecord = {
  id: number;
  kind: ToastKind;
  message: string;
};

type ToastContextValue = {
  toastSuccess: (message: string) => void;
  toastError: (message: string) => void;
  toastInfo: (message: string) => void;
};

const ToastContext = createContext<ToastContextValue>({
  toastSuccess: () => {},
  toastError: () => {},
  toastInfo: () => {},
});

export function ToastProvider({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<ToastRecord | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const show = useCallback((kind: ToastKind, message: string) => {
    clearTimer();
    setToast({ id: Date.now(), kind, message });
    timerRef.current = setTimeout(() => {
      setToast(null);
    }, 3400);
  }, []);

  useEffect(() => () => clearTimer(), []);

  const toastSuccess = useCallback(
    (msg: string) => show("success", msg),
    [show],
  );
  const toastError = useCallback((msg: string) => show("error", msg), [show]);
  const toastInfo = useCallback((msg: string) => show("info", msg), [show]);

  return (
    <ToastContext.Provider value={{ toastSuccess, toastError, toastInfo }}>
      {children}
      {toast && (
        <View
          pointerEvents="box-none"
          style={{ top: insets.top + 10 }}
          className="absolute left-4 right-4 z-50"
        >
          <View
            className={`flex-row items-center gap-3 rounded-xl border px-3.5 py-3 shadow-lg ${
              toast.kind === "success"
                ? "border-emerald-200 bg-emerald-50 dark:border-emerald-800/70 dark:bg-emerald-950"
                : toast.kind === "error"
                  ? "border-red-200 bg-red-50 dark:border-red-800/70 dark:bg-red-950"
                  : "border-border bg-card"
            }`}
          >
            {toast.kind === "success" ? (
              <CheckCircle2 size={18} color="#059669" />
            ) : toast.kind === "error" ? (
              <AlertCircle size={18} color="#dc2626" />
            ) : (
              <Info size={18} color="#059669" />
            )}
            <Text
              className={`flex-1 text-sm font-medium ${
                toast.kind === "success"
                  ? "text-emerald-900 dark:text-emerald-100"
                  : toast.kind === "error"
                    ? "text-red-900 dark:text-red-100"
                    : "text-foreground"
              }`}
              numberOfLines={3}
            >
              {toast.message}
            </Text>
            <Pressable
              hitSlop={8}
              onPress={() => {
                clearTimer();
                setToast(null);
              }}
              className="p-0.5"
            >
              <X size={16} color="#71717a" />
            </Pressable>
          </View>
        </View>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
