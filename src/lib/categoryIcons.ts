import * as LucideIcons from "lucide-react-native";
import type { LucideIcon } from "lucide-react-native";

export const categoryIcons = {
  income: [
    { name: "TrendingUp", label: "Trending Up" },
    { name: "ArrowUpCircle", label: "Arrow Up" },
    { name: "DollarSign", label: "Dollar" },
    { name: "Briefcase", label: "Briefcase" },
    { name: "Gift", label: "Gift" },
    { name: "PiggyBank", label: "Piggy Bank" },
    { name: "Wallet", label: "Wallet" },
    { name: "Award", label: "Award" },
    { name: "TrendingDown", label: "Trending Down" },
  ],
  food: [
    { name: "Coffee", label: "Coffee" },
    { name: "Utensils", label: "Utensils" },
    { name: "Pizza", label: "Pizza" },
    { name: "Apple", label: "Apple" },
    { name: "Wine", label: "Wine" },
    { name: "IceCream", label: "Ice Cream" },
    { name: "Cookie", label: "Cookie" },
    { name: "Cake", label: "Cake" },
  ],
  shopping: [
    { name: "ShoppingBag", label: "Shopping Bag" },
    { name: "ShoppingCart", label: "Shopping Cart" },
    { name: "Shirt", label: "Shirt" },
    { name: "Package", label: "Package" },
    { name: "Store", label: "Store" },
    { name: "Tag", label: "Tag" },
  ],
  bills: [
    { name: "Home", label: "Home" },
    { name: "Lightbulb", label: "Lightbulb" },
    { name: "Wifi", label: "Wifi" },
    { name: "Phone", label: "Phone" },
    { name: "Zap", label: "Electricity" },
    { name: "Droplet", label: "Water" },
    { name: "Flame", label: "Gas" },
  ],
  transportation: [
    { name: "Car", label: "Car" },
    { name: "Bus", label: "Bus" },
    { name: "Train", label: "Train" },
    { name: "Plane", label: "Plane" },
    { name: "Bike", label: "Bike" },
    { name: "Fuel", label: "Fuel" },
    { name: "CircleParking", label: "Parking" },
  ],
  entertainment: [
    { name: "Popcorn", label: "Popcorn" },
    { name: "Music", label: "Music" },
    { name: "Tv", label: "TV" },
    { name: "Gamepad2", label: "Gaming" },
    { name: "Camera", label: "Camera" },
    { name: "Film", label: "Film" },
    { name: "Ticket", label: "Ticket" },
  ],
  health: [
    { name: "Heart", label: "Health" },
    { name: "Activity", label: "Activity" },
    { name: "Dumbbell", label: "Fitness" },
    { name: "Pill", label: "Medicine" },
    { name: "Stethoscope", label: "Doctor" },
    { name: "HeartPulse", label: "Heart Pulse" },
  ],
  education: [
    { name: "BookOpen", label: "Book" },
    { name: "GraduationCap", label: "Graduation" },
    { name: "Library", label: "Library" },
    { name: "PenTool", label: "Pen" },
    { name: "School", label: "School" },
  ],
  others: [
    { name: "MoreHorizontal", label: "More" },
    { name: "Circle", label: "Circle" },
    { name: "Star", label: "Star" },
    { name: "Sparkles", label: "Sparkles" },
  ],
} as const;

export const allCategoryIcons = Object.values(categoryIcons).flat();

const ALIAS_MAP: Record<string, string> = {
  ParkingSquare: "SquareParking",
  ArrowUpCircle: "CircleArrowUp",
  MoreHorizontal: "Ellipsis",
  IceCream: "IceCreamCone",
};

export function getCategoryIconComponent(iconName?: string | null): LucideIcon {
  const registry = LucideIcons as unknown as Record<string, LucideIcon | undefined>;
  if (iconName) {
    const direct = registry[iconName];
    if (direct) return direct;
    const aliased = ALIAS_MAP[iconName];
    if (aliased && registry[aliased]) return registry[aliased]!;
  }
  return LucideIcons.Circle;
}
