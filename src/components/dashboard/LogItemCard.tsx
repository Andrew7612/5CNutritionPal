"use client";

import NutritionBadge from "@/components/ui/Badge";
import type { MealLogItem, NutritionSourceType } from "@/lib/types/nutrition";

interface LogItemCardProps {
  item: MealLogItem;
  onEdit: (item: MealLogItem) => void;
  onDelete: (itemId: string) => void;
}

export default function LogItemCard({ item, onEdit, onDelete }: LogItemCardProps) {
  const totalCal = item.calories != null ? Math.round(item.calories * item.servingQty) : null;

  return (
    <div className="flex items-center justify-between py-2 px-1 group">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-medium text-sm truncate">{item.itemName}</span>
          <NutritionBadge sourceType={item.sourceType as NutritionSourceType} />
        </div>
        <p className="text-xs text-text-muted">
          {item.servingQty} &times; {item.servingLabel}
          {totalCal != null && <span className="ml-2">{totalCal} kcal</span>}
        </p>
      </div>
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={() => onEdit(item)}
          className="text-xs px-2 py-1 rounded hover:bg-gray-100 text-text-muted"
        >
          Edit
        </button>
        <button
          onClick={() => onDelete(item.id)}
          className="text-xs px-2 py-1 rounded hover:bg-red-50 text-red-500"
        >
          Remove
        </button>
      </div>
    </div>
  );
}
