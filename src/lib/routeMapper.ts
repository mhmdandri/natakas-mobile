import { router } from "expo-router";

/**
 * Translates backend / web quick-link paths (e.g. `/dashboard/transactions?q=kopi&type=expense`)
 * into native Expo Router navigations while preserving query parameters.
 */
export function navigateFromWebHref(href: string) {
  const trimmed = href.trim();
  if (!trimmed.startsWith("/")) return;

  const [rawPath, rawQuery = ""] = trimmed.split("?");
  const params: Record<string, string> = {};
  if (rawQuery) {
    const search = new URLSearchParams(rawQuery);
    search.forEach((value, key) => {
      params[key] = value;
    });
  }

  const normalized = rawPath.replace(/\/+$/, "") || "/";

  if (normalized === "/dashboard" || normalized === "/") {
    router.push("/(tabs)");
    return;
  }
  if (normalized === "/dashboard/transactions") {
    router.push({ pathname: "/(tabs)/transactions", params });
    return;
  }
  if (normalized === "/dashboard/accounts") {
    router.push("/(tabs)/accounts");
    return;
  }
  if (normalized === "/dashboard/reports") {
    router.push("/(tabs)/reports");
    return;
  }
  if (normalized === "/dashboard/split-bills") {
    router.push("/(tabs)/split-bills");
    return;
  }
  if (normalized === "/dashboard/assistant") {
    router.push("/(tabs)/assistant");
    return;
  }
  if (normalized === "/dashboard/groups") {
    router.push({ pathname: "/(tabs)/groups", params });
    return;
  }
  if (normalized.startsWith("/dashboard/groups/")) {
    const groupId = normalized.slice("/dashboard/groups/".length).split("/")[0];
    if (groupId) {
      router.push({ pathname: "/groups/[id]", params: { id: groupId } });
      return;
    }
  }
  if (normalized === "/dashboard/profile") {
    router.push({ pathname: "/profile", params });
    return;
  }
  if (normalized === "/dashboard/notifications") {
    router.push("/notifications");
  }
}
