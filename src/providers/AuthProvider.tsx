import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, clearAccessToken, Failure, getErrorMessage, onExpired, refresh } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";
import type { AuthMeResponse } from "@/types/auth";

type AuthContextValue = {
  user: AuthMeResponse | null;
  isLoading: boolean;
  isLoggingOut: boolean;
  bootError: string;
  identify: () => Promise<AuthMeResponse>;
  setUser: (updater: (prev: AuthMeResponse | null) => AuthMeResponse | null) => void;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue>({
  user: null,
  isLoading: true,
  isLoggingOut: false,
  bootError: "",
  identify: async () => {
    throw new Error("AuthProvider not mounted");
  },
  setUser: () => {},
  logout: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [booted, setBooted] = useState(false);
  const [hasSession, setHasSession] = useState(false);
  const [bootError, setBootError] = useState("");
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const meQuery = useQuery<AuthMeResponse>({
    queryKey: queryKeys.auth.me,
    queryFn: () => api<AuthMeResponse>("auth/me"),
    enabled: booted && hasSession,
    staleTime: 60_000,
    retry: false,
  });

  useEffect(() => {
    onExpired(() => {
      setHasSession(false);
      qc.setQueryData(queryKeys.auth.me, undefined);
      qc.clear();
    });

    let active = true;
    refresh()
      .then(() => {
        if (active) setHasSession(true);
      })
      .catch((e) => {
        if (!active) return;
        if (!(e instanceof Failure && [400, 401, 403].includes(e.status))) {
          setBootError(getErrorMessage(e));
        }
      })
      .finally(() => {
        if (active) setBooted(true);
      });

    return () => {
      active = false;
      onExpired(() => {});
    };
  }, [qc]);

  const identify = useCallback(async () => {
    setBootError("");
    const me = await qc.fetchQuery<AuthMeResponse>({
      queryKey: queryKeys.auth.me,
      queryFn: () => api<AuthMeResponse>("auth/me"),
    });
    setHasSession(true);
    return me;
  }, [qc]);

  const setUser = useCallback(
    (updater: (prev: AuthMeResponse | null) => AuthMeResponse | null) => {
      qc.setQueryData<AuthMeResponse | undefined>(queryKeys.auth.me, (prev) => {
        const next = updater(prev ?? null);
        return next ?? undefined;
      });
    },
    [qc],
  );

  const logout = useCallback(async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await api("auth/logout", "POST").catch(() => {});
    } finally {
      clearAccessToken();
      setHasSession(false);
      qc.clear();
      setIsLoggingOut(false);
    }
  }, [isLoggingOut, qc]);

  const user = hasSession ? (meQuery.data ?? null) : null;
  const isLoading = !booted || (hasSession && meQuery.isLoading && !meQuery.data);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isLoggingOut,
        bootError,
        identify,
        setUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
