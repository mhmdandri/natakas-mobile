import { Platform } from "react-native";
import Constants from "expo-constants";
import { File as ExpoFile } from "expo-file-system";

const host =
  Constants.expoConfig?.hostUri?.split(":")[0] ||
  (Platform.OS === "android" ? "10.0.2.2" : "localhost");

export const base = (
  process.env.EXPO_PUBLIC_API_URL || `http://${host}:8080/api/v1`
).replace(/\/$/, "");

export function getWebOrigin(): string {
  const explicit = process.env.EXPO_PUBLIC_WEB_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, "");
  const turnstile = process.env.EXPO_PUBLIC_TURNSTILE_URL?.trim();
  if (turnstile) {
    try {
      return new URL(turnstile).origin;
    } catch {
      // ignore invalid URL
    }
  }
  return base.replace(/\/api\/v1$/, "").replace(":8080", ":3000");
}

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
  timeoutMs = 25000,
): Promise<T> {
  if (!__DEV__ && !base.startsWith("https://")) {
    throw new Error("Atur EXPO_PUBLIC_API_URL ke alamat HTTPS backend.");
  }

  const normalizedPath = path.replace(/^\//, "");
  const isMultipart = data instanceof FormData;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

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
    return api<T>(normalizedPath, method, data, false, timeoutMs);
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

function detectImageSpecFromBytes(
  bytes: Uint8Array,
): { mime: string; ext: string } | null {
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return { mime: "image/png", ext: ".png" };
  }
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return { mime: "image/jpeg", ext: ".jpg" };
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { mime: "image/webp", ext: ".webp" };
  }
  return null;
}

export async function appendFileToFormData(
  formData: FormData,
  fieldName: string,
  options: {
    uri: string;
    name?: string | null;
    mimeType?: string | null;
    webFile?: Blob | null;
    detectImageType?: boolean;
    maxBytes?: number;
  },
): Promise<void> {
  const {
    uri,
    name,
    mimeType,
    webFile,
    detectImageType = false,
    maxBytes,
  } = options;

  const cleanBaseName =
    (name || "file")
      .replace(/\.[^.]+$/, "")
      .replace(/[^a-zA-Z0-9_-]/g, "") || "file";

  if (Platform.OS === "web") {
    const blob = webFile ?? (await (await fetch(uri)).blob());
    if (maxBytes && blob.size > maxBytes) {
      throw new Error(
        `Ukuran file maksimal ${Math.round(maxBytes / (1024 * 1024))}MB.`,
      );
    }
    let finalName = name || cleanBaseName;
    if (detectImageType) {
      const head = new Uint8Array(await blob.slice(0, 16).arrayBuffer());
      const detected = detectImageSpecFromBytes(head);
      const ext =
        detected?.ext ??
        (blob.type === "image/png"
          ? ".png"
          : blob.type === "image/webp"
            ? ".webp"
            : ".jpg");
      finalName = `${cleanBaseName}${ext}`;
    }
    formData.append(fieldName, blob, finalName);
    return;
  }

  let bytes: Uint8Array;
  try {
    const expoFile = new ExpoFile(uri);
    bytes = await expoFile.bytes();
  } catch {
    const res = await fetch(uri);
    bytes = new Uint8Array(await res.arrayBuffer());
  }

  if (bytes.byteLength === 0) {
    throw new Error("File kosong atau tidak dapat dibaca.");
  }
  if (maxBytes && bytes.byteLength > maxBytes) {
    throw new Error(
      `Ukuran file maksimal ${Math.round(maxBytes / (1024 * 1024))}MB.`,
    );
  }

  let finalMime = mimeType || "application/octet-stream";
  let finalName = name || cleanBaseName;

  if (detectImageType) {
    const detected = detectImageSpecFromBytes(bytes);
    if (detected) {
      finalMime = detected.mime;
      finalName = `${cleanBaseName}${detected.ext}`;
    } else {
      const lower = finalMime.toLowerCase();
      const ext =
        lower === "image/png"
          ? ".png"
          : lower === "image/webp"
            ? ".webp"
            : ".jpg";
      finalMime =
        ext === ".png"
          ? "image/png"
          : ext === ".webp"
            ? "image/webp"
            : "image/jpeg";
      finalName = `${cleanBaseName}${ext}`;
    }
  }

  // Expo SDK 58 WinterCG convertFormDataAsync expects `{ name, type, bytes() }` (not `{ uri }`).
  const part = {
    name: finalName,
    type: finalMime,
    bytes: async () => bytes,
  };
  formData.append(fieldName, part as unknown as Blob);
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
