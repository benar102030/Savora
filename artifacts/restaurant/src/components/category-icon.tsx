import { CakeSlice, Coffee, Grid3X3, Pizza, type LucideIcon, UtensilsCrossed } from "lucide-react";
import { cn } from "@/lib/utils";

const iconMap: Record<string, LucideIcon> = {
  utensils: UtensilsCrossed,
  utensil: UtensilsCrossed,
  cutlery: UtensilsCrossed,
  food: UtensilsCrossed,
  pizza: Pizza,
  "pizza-slice": Pizza,
  cake: CakeSlice,
  dessert: CakeSlice,
  "cake-slice": CakeSlice,
  coffee: Coffee,
  tea: Coffee,
  drink: Coffee,
  drinks: Coffee,
};

function isEmojiLike(value: string) {
  return /[\u2190-\u2bff\u2600-\u27bf\ud83c-\udfff]/u.test(value);
}

type CategoryIconProps = {
  icon?: string | null;
  className?: string;
};

export function CategoryIcon({ icon, className }: CategoryIconProps) {
  const normalized = icon?.trim().toLowerCase() ?? "";
  const Icon = iconMap[normalized] ?? Grid3X3;

  if (icon?.trim() && isEmojiLike(icon)) {
    return (
      <span aria-hidden="true" className={cn("inline-flex items-center justify-center leading-none", className)}>
        {icon}
      </span>
    );
  }

  if (!normalized) {
    return <UtensilsCrossed aria-hidden="true" className={className} />;
  }

  return <Icon aria-hidden="true" className={className} />;
}
