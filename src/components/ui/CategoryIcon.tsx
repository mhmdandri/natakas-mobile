import { createElement } from "react";
import { View } from "react-native";
import { getCategoryIconComponent } from "@/lib/categoryIcons";
import { resolveCategoryColor, toSoftBackground } from "@/lib/categoryColor";
import { usePreferences } from "@/providers/PreferencesProvider";
import { cn } from "@/lib/utils";

type CategoryIconProps = {
  iconName?: string | null;
  color?: string | null;
  size?: number;
  showBackground?: boolean;
  className?: string;
  adaptToTheme?: boolean;
};

export function CategoryIcon({
  iconName,
  color,
  size = 20,
  showBackground = true,
  className,
  adaptToTheme = true,
}: CategoryIconProps) {
  const { isDark } = usePreferences();
  const iconComponent = getCategoryIconComponent(iconName);
  const resolvedColor = adaptToTheme
    ? resolveCategoryColor(color, isDark ? "dark" : "light")
    : color || (isDark ? "#d4d4d8" : "#52525b");

  const iconEl = createElement(iconComponent, { size, color: resolvedColor });

  if (!showBackground) {
    return iconEl;
  }

  return (
    <View
      className={cn(
        "h-10 w-10 shrink-0 items-center justify-center rounded-lg",
        className,
      )}
      style={{ backgroundColor: toSoftBackground(resolvedColor) }}
    >
      {iconEl}
    </View>
  );
}
