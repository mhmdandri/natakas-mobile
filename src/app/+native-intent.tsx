// The browser session consumes the Google ticket. Do not expose it as route params.
export function redirectSystemPath({
  path,
}: {
  path: string;
  initial: boolean;
}) {
  return path.startsWith("natakas://oauth") ? "/" : path;
}
