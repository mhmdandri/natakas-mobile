import { Platform } from "react-native";
import Constants from "expo-constants";

const host =
  Constants.expoConfig?.hostUri?.split(":")[0] ||
  (Platform.OS === "android" ? "10.0.2.2" : "localhost");

export const base = (
  process.env.EXPO_PUBLIC_API_URL || `http://${host}:8080/api/v1`
).replace(/\/$/, "");

export const asset = (path?: string | null) => {
  if (!path) return "";
  const trimmed = path.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    return trimmed;
  }
  return `${base.replace(/\/api\/v1$/, "")}/${trimmed.replace(/^\//, "")}`;
};

let accessToken = "";
let refreshing: Promise<void> | undefined;
let onSessionExpired: () => void = () => {};

export function onExpired(fn: () => void) {
  onSessionExpired = fn;
}

export function clearAccessToken() {
  accessToken = "";
}

export class Failure extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
  ) {
    super(message);
    this.name = "Failure";
  }
}

export async function api<T = any>(
  path: string,
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE" = "GET",
  data?: unknown,
  retry = true,
): Promise<T> {
  if (!__DEV__ && !base.startsWith("https://")) {
    throw new Error("Atur EXPO_PUBLIC_API_URL ke alamat HTTPS backend.");
  }

  const normalizedPath = path.replace(/^\//, "");
  const isMultipart = data instanceof FormData;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);

  const response = await fetch(`${base}/${normalizedPath}`, {
    method,
    credentials: "include",
    headers: {
      ...(!isMultipart && data !== undefined
        ? { "Content-Type": "application/json" }
        : {}),
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
    body:
      data === undefined
        ? undefined
        : isMultipart
          ? data
          : JSON.stringify(data),
    signal: controller.signal,
  }).finally(() => clearTimeout(timeout));

  if (
    response.status === 401 &&
    retry &&
    (!normalizedPath.startsWith("auth/") || normalizedPath === "auth/me")
  ) {
    await refresh();
    return api<T>(normalizedPath, method, data, false);
  }

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Failure(
      String(
        result.error ||
          result.message ||
          `Permintaan gagal (${response.status})`,
      ),
      response.status,
      typeof result.code === "string" ? result.code : undefined,
    );
  }

  if (typeof result.access_token === "string" && result.access_token) {
    accessToken = result.access_token;
  }
  if (normalizedPath === "auth/logout") {
    accessToken = "";
  }

  return result as T;
}

export function refresh() {
  if (!refreshing) {
    refreshing = api("auth/refresh", "POST")
      .then(() => {})
      .catch((e) => {
        if (e instanceof Failure && [400, 401, 403].includes(e.status)) {
          accessToken = "";
          onSessionExpired();
        }
        throw e;
      })
      .finally(() => {
        refreshing = undefined;
      });
  }
  return refreshing;
}

export async function list<T>(path: string): Promise<T[]> {
  try {
    const res = await api<{ data?: T[] }>(path);
    return res.data ?? [];
  } catch (e) {
    if (e instanceof Failure && e.status === 404) return [];
    throw e;
  }
}

export function getErrorMessage(
  e: unknown,
  fallback = "Terjadi kesalahan. Silakan coba lagi.",
): string {
  if (e instanceof TypeError) {
    return `Tidak dapat terhubung ke ${base}`;
  }
  if (e instanceof Error && e.message) {
    return e.message;
  }
  return fallback;
}
