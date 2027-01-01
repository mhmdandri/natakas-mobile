import { Pressable, Text, View } from "react-native";
import { cn } from "@/lib/utils";

type SuggestionChipsProps = {
  prompts: string[];
  onSelect: (prompt: string) => void;
  className?: string;
};

function formatPromptLabel(prompt: string): string {
  return prompt.trim() === "Catat pengeluaran"
    ? "Catat pengeluaran..."
    : prompt;
}

export function SuggestionChips({
  prompts,
  onSelect,
  className,
}: SuggestionChipsProps) {
  if (prompts.length === 0) return null;

  return (
    <View className={cn("flex-row flex-wrap gap-1.5", className)}>
      {prompts.map((prompt, idx) => (
        <Pressable
          key={`${prompt}-${idx}`}
          onPress={() => onSelect(prompt)}
          className="rounded-full border border-border bg-card px-3 py-1.5 active:border-emerald-500/60 active:bg-muted"
        >
          <Text className="text-[11px] font-medium text-muted-foreground">
            {formatPromptLabel(prompt)}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
