import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react-native";
import type { Category } from "@/types/category";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { Input } from "@/components/ui/Input";
import {
  getContrastColor,
  resolveCategoryColor,
} from "@/lib/categoryColor";
import { usePreferences } from "@/providers/PreferencesProvider";

type CategoryPickerProps = {
  data: Category[];
  selectedCategory?: Category;
  onSelectCategory: (category: Category) => void;
  showAddNew?: boolean;
  onAddNew?: () => void;
  canDeleteCategory?: (category: Category) => boolean;
  onDeleteCategory?: (category: Category) => void;
  initialVisibleCount?: number;
};

export function CategoryPicker({
  data: categories,
  selectedCategory,
  onSelectCategory,
  showAddNew = true,
  onAddNew,
  canDeleteCategory,
  onDeleteCategory,
  initialVisibleCount = 6,
}: CategoryPickerProps) {
  const { isDark } = usePreferences();
  const [searchQuery, setSearchQuery] = useState("");
  const [isExpanded, setIsExpanded] = useState(false);

  const filteredCategories = useMemo(
    () =>
      categories.filter((cat) =>
        cat.name.toLowerCase().includes(searchQuery.trim().toLowerCase()),
      ),
    [categories, searchQuery],
  );

  const isSearching = searchQuery.trim().length > 0;
  const hasMore =
    !isSearching && filteredCategories.length > initialVisibleCount;

  const visibleCategories = useMemo(() => {
    if (isSearching || isExpanded) return filteredCategories;
    return filteredCategories.slice(0, initialVisibleCount);
  }, [filteredCategories, initialVisibleCount, isExpanded, isSearching]);

  const shouldShowAdd =
    showAddNew && Boolean(onAddNew) && (isSearching || isExpanded || !hasMore);

  const mutedColor = isDark ? "#a1a1aa" : "#71717a";

  return (
    <View className="gap-3">
      <View className="relative justify-center">
        <View className="absolute left-3 z-10">
          <Search size={16} color={mutedColor} />
        </View>
        <Input
          value={searchQuery}
          onChangeText={(val) => {
            setSearchQuery(val);
            if (!val.trim()) setIsExpanded(false);
          }}
          placeholder="Cari kategori..."
          className="h-10 pl-9 pr-9"
        />
        {searchQuery ? (
          <Pressable
            hitSlop={8}
            onPress={() => {
              setSearchQuery("");
              setIsExpanded(false);
            }}
            className="absolute right-3 z-10"
          >
            <X size={16} color={mutedColor} />
          </Pressable>
        ) : null}
      </View>

      <View className="flex-row flex-wrap -mx-1">
        {visibleCategories.map((category) => {
          const isSelected = selectedCategory?.id === category.id;
          const isDeletable =
            Boolean(onDeleteCategory) && Boolean(canDeleteCategory?.(category));
          const resolvedBg = category.color
            ? resolveCategoryColor(category.color, isDark ? "dark" : "light")
            : undefined;
          const iconContrast = resolvedBg
            ? getContrastColor(resolvedBg)
            : undefined;

          return (
            <View key={category.id} className="w-1/3 p-1">
              <Pressable
                onPress={() => onSelectCategory(category)}
                className={`relative items-center gap-1.5 rounded-lg border p-2.5 ${
                  isSelected
                    ? "border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40"
                    : "border-border bg-background active:bg-muted"
                }`}
              >
                {isSelected && (
                  <View className="absolute right-1 top-1 h-4 w-4 items-center justify-center rounded-full bg-emerald-600">
                    <Check size={10} color="#ffffff" />
                  </View>
                )}

                {isDeletable && (
                  <Pressable
                    hitSlop={6}
                    onPress={(e) => {
                      e.stopPropagation();
                      onDeleteCategory?.(category);
                    }}
                    className="absolute left-1 top-1 z-10 h-6 w-6 items-center justify-center rounded-full border border-border bg-card"
                  >
                    <Trash2 size={11} color="#ef4444" />
                  </Pressable>
                )}

                <View
                  className="h-9 w-9 items-center justify-center rounded-lg bg-muted"
                  style={resolvedBg ? { backgroundColor: resolvedBg } : undefined}
                >
                  <CategoryIcon
                    iconName={category.icon}
                    color={iconContrast}
                    size={18}
                    showBackground={false}
                    adaptToTheme={!resolvedBg}
                  />
                </View>

                <Text
                  numberOfLines={2}
                  className={`text-center text-xs ${
                    isSelected
                      ? "font-medium text-emerald-900 dark:text-emerald-300"
                      : "text-foreground/80"
                  }`}
                >
                  {category.name}
                </Text>
              </Pressable>
            </View>
          );
        })}

        {shouldShowAdd && (
          <View className="w-1/3 p-1">
            <Pressable
              onPress={onAddNew}
              className="items-center justify-center gap-1.5 rounded-lg border border-dashed border-border bg-muted/40 p-2.5 active:bg-emerald-500/10"
            >
              <View className="h-9 w-9 items-center justify-center rounded-lg bg-muted">
                <Plus size={18} color={mutedColor} />
              </View>
              <Text className="text-center text-xs text-muted-foreground">
                Tambah
              </Text>
            </Pressable>
          </View>
        )}
      </View>

      {hasMore && (
        <Pressable
          onPress={() => setIsExpanded(!isExpanded)}
          className="flex-row items-center justify-center gap-1.5 py-1"
        >
          <Text className="text-xs font-medium text-muted-foreground">
            {isExpanded ? "lebih sedikit" : "lebih banyak"}
          </Text>
          {isExpanded ? (
            <ChevronUp size={15} color={mutedColor} />
          ) : (
            <ChevronDown size={15} color={mutedColor} />
          )}
        </Pressable>
      )}

      {filteredCategories.length === 0 && (
        <View className="items-center py-4">
          <Search size={28} color={mutedColor} style={{ opacity: 0.45 }} />
          <Text className="mt-2 text-sm text-muted-foreground">
            Kategori tidak ditemukan
          </Text>
          <Text className="text-xs text-muted-foreground/80">
            Coba kata kunci lain
          </Text>
        </View>
      )}
    </View>
  );
}
