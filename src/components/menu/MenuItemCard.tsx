"use client";

import NutritionBadge from "@/components/ui/Badge";
import type { MenuItem, NutritionSourceType } from "@/lib/types/nutrition";

interface MenuItemCardProps {
  item: MenuItem;
  onAdd: (item: MenuItem) => void;
}

export default function MenuItemCard({ item, onAdd }: MenuItemCardProps) {
  const n = item.nutrition;

  return (
    <div className="flex items-start justify-between py-3 px-1 border-b border-border last:border-b-0">
      <div className="flex-1 min-w-0 mr-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-medium text-sm">{item.name}</span>
          {n && <NutritionBadge sourceType={n.sourceType as NutritionSourceType} />}
        </div>
        {item.station && (
          <p className="text-xs text-text-muted capitalize mt-0.5">{item.station}</p>
        )}
        {n && n.sourceType !== "unavailable" && (
          <div className="flex gap-3 mt-1 text-xs text-text-muted">
            {n.calories != null && <span>{n.calories} kcal</span>}
            {n.proteinG != null && <span className="text-protein">{n.proteinG}g P</span>}
            {n.carbsG != null && <span className="text-carbs">{n.carbsG}g C</span>}
            {n.fatG != null && <span className="text-fat">{n.fatG}g F</span>}
          </div>
        )}
        {n && <p className="text-xs text-text-muted mt-0.5">{n.servingLabel}</p>}
        {item.dietaryFlags.length > 0 && (
          <div className="flex gap-1 mt-1">
            {item.dietaryFlags.map((f) => (
              <span key={f} className="text-xs bg-green-50 text-green-600 px-1.5 py-0.5 rounded">
                {f}
              </span>
            ))}
          </div>
        )}
      </div>
      <button
        onClick={() => onAdd(item)}
        className="flex-shrink-0 bg-primary text-white text-xs font-medium px-3 py-1.5 rounded-lg hover:bg-primary-dark transition-colors"
      >
        + Add
      </button>
    </div>
  );
}
