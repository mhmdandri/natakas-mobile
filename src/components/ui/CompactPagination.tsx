import { Text, View } from "react-native";
import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { Button } from "./Button";
import { cn } from "@/lib/utils";
import { usePreferences } from "@/providers/PreferencesProvider";

type PaginationMeta = {
  page: number;
  limit: number;
  total_items: number;
  total_pages: number;
};

type CompactPaginationProps = {
  pagination?: PaginationMeta;
  itemLabel?: string;
  isDisabled?: boolean;
  onPageChange?: (nextPage: number) => void;
  className?: string;
};

export function CompactPagination({
  pagination,
  itemLabel = "item",
  isDisabled = false,
  onPageChange,
  className,
}: CompactPaginationProps) {
  const { isDark } = usePreferences();
  if (!pagination || pagination.total_pages <= 1) return null;

  const { page, total_pages, total_items } = pagination;
  const iconColor = isDark ? "#fafafa" : "#18181b";

  return (
    <View
      className={cn(
        "flex-row items-center justify-between gap-2 border-t border-border/70 pt-3",
        className,
      )}
    >
      <Text className="text-xs text-muted-foreground">
        Hal. <Text className="font-medium text-foreground">{page}</Text> /{" "}
        {total_pages} · {total_items} {itemLabel}
      </Text>
      <View className="flex-row items-center gap-1.5">
        <Button
          variant="outline"
          size="icon"
          disabled={isDisabled || page <= 1}
          onPress={() => onPageChange?.(page - 1)}
          accessibilityLabel="Halaman sebelumnya"
          className="h-8 w-8"
        >
          <ChevronLeft size={16} color={iconColor} />
        </Button>
        <Button
          variant="outline"
          size="icon"
          disabled={isDisabled || page >= total_pages}
          onPress={() => onPageChange?.(page + 1)}
          accessibilityLabel="Halaman berikutnya"
          className="h-8 w-8"
        >
          <ChevronRight size={16} color={iconColor} />
        </Button>
      </View>
    </View>
  );
}
