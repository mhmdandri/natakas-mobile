import { Text, View } from "react-native";
import { cn } from "@/lib/utils";

type BadgeVariant = "default" | "secondary" | "outline" | "destructive";

type BadgeProps = {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
  textClassName?: string;
};

const containerVariants: Record<BadgeVariant, string> = {
  default: "bg-primary border-transparent",
  secondary: "bg-secondary border-transparent",
  outline: "bg-transparent border-border",
  destructive: "bg-red-600 border-transparent",
};

const textVariants: Record<BadgeVariant, string> = {
  default: "text-primary-foreground",
  secondary: "text-secondary-foreground",
  outline: "text-foreground",
  destructive: "text-white",
};

export function Badge({
  children,
  variant = "default",
  className,
  textClassName,
}: BadgeProps) {
  return (
    <View
      className={cn(
        "flex-row items-center rounded-full border px-2 py-0.5",
        containerVariants[variant],
        className,
      )}
    >
      {typeof children === "string" || typeof children === "number" ? (
        <Text
          className={cn(
            "text-[11px] font-medium",
            textVariants[variant],
            textClassName,
          )}
        >
          {children}
        </Text>
      ) : (
        children
      )}
    </View>
  );
}
