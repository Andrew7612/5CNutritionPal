"use client";

import type { MealLogItem, MealPeriod } from "@/lib/types/nutrition";
import { MEAL_PERIOD_LABELS } from "@/lib/types/nutrition";
import LogItemCard from "./LogItemCard";

interface MealSectionProps {
  mealPeriod: MealPeriod;
  items: MealLogItem[];
  onEdit: (item: MealLogItem) => void;
  onDelete: (itemId: string) => void;
}

export default function MealSection({ mealPeriod, items, onEdit, onDelete }: MealSectionProps) {
  const sectionCal = items.reduce(
    (sum, i) => sum + (i.calories ?? 0) * i.servingQty,
    0
  );

  return (
    <div className="py-3">
      <div className="flex justify-between items-center mb-1">
        <h3 className="font-semibold text-sm">{MEAL_PERIOD_LABELS[mealPeriod]}</h3>
        {items.length > 0 && (
          <span className="text-xs text-text-muted">{Math.round(sectionCal)} kcal</span>
        )}
      </div>
      {items.length === 0 ? (
        <p className="text-xs text-text-muted italic py-1">No items logged</p>
      ) : (
        <div className="divide-y divide-border">
          {items.map((item) => (
            <LogItemCard key={item.id} item={item} onEdit={onEdit} onDelete={onDelete} />
          ))}
        </div>
      )}
    </div>
  );
}
