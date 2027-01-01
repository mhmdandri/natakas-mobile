import { useState } from "react";
import { Image, Text, View } from "react-native";
import { asset } from "@/lib/api";
import { cn } from "@/lib/utils";

type UserAvatarProps = {
  src?: string | null;
  initial: string;
  size?: number;
  className?: string;
  textClassName?: string;
};

export function UserAvatar({
  src,
  initial,
  size = 38,
  className,
  textClassName,
}: UserAvatarProps) {
  const resolved = asset(src);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = Boolean(resolved) && failedSrc === resolved;

  if (resolved && !failed) {
    return (
      <Image
        key={resolved}
        source={{ uri: resolved }}
        onError={() => setFailedSrc(resolved)}
        style={{ width: size, height: size, borderRadius: size / 2 }}
        className={cn("bg-muted", className)}
        resizeMode="cover"
      />
    );
  }

  return (
    <View
      style={{ width: size, height: size, borderRadius: size / 2 }}
      className={cn(
        "items-center justify-center bg-emerald-600",
        className,
      )}
    >
      <Text className={cn("font-semibold text-white text-sm", textClassName)}>
        {(initial || "?").slice(0, 1).toUpperCase()}
      </Text>
    </View>
  );
}
