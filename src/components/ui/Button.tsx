import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, Text, type PressableProps } from "react-native";
import { cn } from "@/lib/utils";

type ButtonVariant = "default" | "outline" | "secondary" | "ghost" | "destructive";
type ButtonSize = "default" | "sm" | "icon";

export type ButtonProps = Omit<PressableProps, "children"> & {
  children?: ReactNode;
  label?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  className?: string;
  textClassName?: string;
};

const variantClasses: Record<ButtonVariant, string> = {
  default: "bg-emerald-600 active:bg-emerald-700 border border-transparent",
  outline:
    "bg-card border border-border active:bg-muted dark:bg-transparent dark:border-zinc-700",
  secondary: "bg-secondary active:opacity-80 border border-transparent",
  ghost: "bg-transparent active:bg-muted border border-transparent",
  destructive: "bg-red-600 active:bg-red-700 border border-transparent",
};

const textClasses: Record<ButtonVariant, string> = {
  default: "text-white",
  outline: "text-foreground",
  secondary: "text-secondary-foreground",
  ghost: "text-foreground",
  destructive: "text-white",
};

const sizeClasses: Record<ButtonSize, string> = {
  default: "h-10 px-4 rounded-lg",
  sm: "h-9 px-3 rounded-lg",
  icon: "h-9 w-9 rounded-lg p-0",
};

export function Button({
  children,
  label,
  variant = "default",
  size = "default",
  loading = false,
  disabled,
  className,
  textClassName,
  ...props
}: ButtonProps) {
  const isDisabled = Boolean(disabled || loading);
  return (
    <Pressable
      accessibilityRole="button"
      disabled={isDisabled}
      className={cn(
        "flex-row items-center justify-center gap-1.5",
        variantClasses[variant],
        sizeClasses[size],
        isDisabled && "opacity-50",
        className,
      )}
      {...props}
    >
      {loading && (
        <ActivityIndicator
          size="small"
          color={variant === "default" || variant === "destructive" ? "#ffffff" : "#059669"}
        />
      )}
      {label ? (
        <Text
          className={cn(
            "text-sm font-medium",
            textClasses[variant],
            textClassName,
          )}
          numberOfLines={1}
        >
          {label}
        </Text>
      ) : typeof children === "string" ? (
        <Text
          className={cn(
            "text-sm font-medium",
            textClasses[variant],
            textClassName,
          )}
          numberOfLines={1}
        >
          {children}
        </Text>
      ) : (
        children
      )}
    </Pressable>
  );
}
