import { TextInput, type TextInputProps } from "react-native";
import { cn } from "@/lib/utils";
import { usePreferences } from "@/providers/PreferencesProvider";

export function Input({ className, placeholderTextColor, ...props }: TextInputProps) {
  const { isDark } = usePreferences();
  return (
    <TextInput
      placeholderTextColor={
        placeholderTextColor ?? (isDark ? "#71717a" : "#9ca3af")
      }
      className={cn(
        "h-11 w-full rounded-lg border border-gray-300 bg-white px-3.5 text-sm text-foreground dark:border-zinc-700 dark:bg-zinc-900",
        props.editable === false && "opacity-60",
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({
  className,
  placeholderTextColor,
  ...props
}: TextInputProps) {
  const { isDark } = usePreferences();
  return (
    <TextInput
      multiline
      textAlignVertical="top"
      placeholderTextColor={
        placeholderTextColor ?? (isDark ? "#71717a" : "#9ca3af")
      }
      className={cn(
        "min-h-24 w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-foreground dark:border-zinc-700 dark:bg-zinc-900",
        props.editable === false && "opacity-60",
        className,
      )}
      {...props}
    />
  );
}
