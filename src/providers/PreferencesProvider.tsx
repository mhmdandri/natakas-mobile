import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { Appearance, Platform, useColorScheme } from "react-native";
import { File, Paths } from "expo-file-system";
import { StatusBar } from "expo-status-bar";

export type ThemeMode = "system" | "light" | "dark";

export type PreferencesState = {
  theme: ThemeMode;
  language: "id" | "en";
  currency: string;
  showBalance: boolean;
  email: boolean;
  push: boolean;
  budgetAlert: boolean;
  transactionReminder: boolean;
  profilePublic: boolean;
};

const DEFAULT_PREFS: PreferencesState = {
  theme: "system",
  language: "id",
  currency: "IDR",
  showBalance: true,
  email: true,
  push: true,
  budgetAlert: true,
  transactionReminder: false,
  profilePublic: false,
};

type PreferencesContextValue = {
  prefs: PreferencesState;
  isDark: boolean;
  updatePrefs: (change: Partial<PreferencesState>) => void;
  toggleBalanceVisibility: () => void;
};

const PreferencesContext = createContext<PreferencesContextValue>({
  prefs: DEFAULT_PREFS,
  isDark: false,
  updatePrefs: () => {},
  toggleBalanceVisibility: () => {},
});

function readPrefsFile(file: File | null): PreferencesState {
  if (!file) return DEFAULT_PREFS;
  try {
    if (file.exists) {
      return { ...DEFAULT_PREFS, ...JSON.parse(file.textSync()) };
    }
  } catch {
    // ignore corrupt preferences file
  }
  return DEFAULT_PREFS;
}

export function PreferencesProvider({
  uid = "default",
  children,
}: {
  uid?: string;
  children: ReactNode;
}) {
  const systemScheme = useColorScheme();
  const file = useMemo(() => {
    if (Platform.OS === "web") return null;
    try {
      return new File(Paths.document, `natakas-settings-${uid}.json`);
    } catch {
      return null;
    }
  }, [uid]);

  const [prefs, setPrefs] = useState<PreferencesState>(() =>
    readPrefsFile(file),
  );

  // Sync theme with React Native Appearance so NativeWind v5 `dark:` classes respond live
  useEffect(() => {
    if (Platform.OS === "web") return;
    try {
      if (prefs.theme === "system") {
        Appearance.setColorScheme("unspecified");
      } else {
        Appearance.setColorScheme(prefs.theme);
      }
    } catch {
      // ignore on platforms without setColorScheme
    }
  }, [prefs.theme]);

  const updatePrefs = useCallback(
    (change: Partial<PreferencesState>) => {
      setPrefs((prev) => {
        const next = { ...prev, ...change };
        if (file) {
          try {
            file.write(JSON.stringify(next));
          } catch {
            // ignore write error
          }
        }
        return next;
      });
    },
    [file],
  );

  const toggleBalanceVisibility = useCallback(() => {
    updatePrefs({ showBalance: !prefs.showBalance });
  }, [prefs.showBalance, updatePrefs]);

  const isDark =
    prefs.theme === "dark" ||
    (prefs.theme === "system" && systemScheme === "dark");

  return (
    <PreferencesContext.Provider
      value={{ prefs, isDark, updatePrefs, toggleBalanceVisibility }}
    >
      <StatusBar style={isDark ? "light" : "dark"} />
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  return useContext(PreferencesContext);
}
