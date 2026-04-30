"use client";

import { useState } from "react";
import type { MenuItem, MealPeriod, NutritionSourceType } from "@/lib/types/nutrition";
import { MEAL_PERIOD_LABELS } from "@/lib/types/nutrition";
import NutritionBadge from "@/components/ui/Badge";

const LOG_PERIODS: MealPeriod[] = ["breakfast", "lunch", "dinner", "snack"];
const QTY_OPTIONS = [0.5, 1, 1.5, 2, 2.5, 3];

interface AddToLogModalProps {
  item: MenuItem;
  onClose: () => void;
  onAdd: (data: {
    menuItemId: string;
    mealPeriod: MealPeriod;
    servingQty: number;
    itemName: string;
    servingLabel: string;
    calories: number | null;
    proteinG: number | null;
    carbsG: number | null;
    fatG: number | null;
    sourceType: NutritionSourceType;
  }) => void;
}

export default function AddToLogModal({ item, onClose, onAdd }: AddToLogModalProps) {
  const [qty, setQty] = useState(1);
  const [meal, setMeal] = useState<MealPeriod>("lunch");

  const n = item.nutrition;
  const scaledCal = n?.calories != null ? Math.round(n.calories * qty) : null;
  const scaledP = n?.proteinG != null ? Math.round(n.proteinG * qty * 10) / 10 : null;
  const scaledC = n?.carbsG != null ? Math.round(n.carbsG * qty * 10) / 10 : null;
  const scaledF = n?.fatG != null ? Math.round(n.fatG * qty * 10) / 10 : null;

  function handleSubmit() {
    onAdd({
      menuItemId: item.id,
      mealPeriod: meal,
      servingQty: qty,
      itemName: item.name,
      servingLabel: n?.servingLabel ?? "1 serving",
      calories: n?.calories ?? null,
      proteinG: n?.proteinG ?? null,
      carbsG: n?.carbsG ?? null,
      fatG: n?.fatG ?? null,
      sourceType: n?.sourceType ?? "unavailable",
    });
  }

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-end sm:items-center justify-center">
      <div className="bg-card w-full max-w-md rounded-t-2xl sm:rounded-2xl p-5 space-y-4 max-h-[85vh] overflow-y-auto">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="font-semibold text-lg">{item.name}</h3>
            {item.station && (
              <p className="text-sm text-text-muted capitalize">{item.station}</p>
            )}
          </div>
          <button onClick={onClose} className="text-text-muted hover:text-text text-xl leading-none">&times;</button>
        </div>

        {n && (
          <div className="flex items-center gap-2">
            <NutritionBadge sourceType={n.sourceType} />
            <span className="text-xs text-text-muted">{n.servingLabel}</span>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium mb-2">Servings</label>
          <div className="flex gap-2 flex-wrap">
            {QTY_OPTIONS.map((q) => (
              <button
                key={q}
                onClick={() => setQty(q)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
                  qty === q
                    ? "bg-primary text-white border-primary"
                    : "border-border hover:border-primary/40"
                }`}
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Meal</label>
          <div className="flex gap-2 flex-wrap">
            {LOG_PERIODS.map((p) => (
              <button
                key={p}
                onClick={() => setMeal(p)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
                  meal === p
                    ? "bg-primary text-white border-primary"
                    : "border-border hover:border-primary/40"
                }`}
              >
                {MEAL_PERIOD_LABELS[p]}
              </button>
            ))}
          </div>
        </div>

        {n && n.sourceType !== "unavailable" && (
          <div className="bg-gray-50 rounded-lg p-3 grid grid-cols-4 gap-2 text-center text-xs">
            <div>
              <div className="font-semibold text-base">{scaledCal ?? "—"}</div>
              <div className="text-text-muted">kcal</div>
            </div>
            <div>
              <div className="font-semibold text-base text-protein">{scaledP ?? "—"}</div>
              <div className="text-text-muted">protein</div>
            </div>
            <div>
              <div className="font-semibold text-base text-carbs">{scaledC ?? "—"}</div>
              <div className="text-text-muted">carbs</div>
            </div>
            <div>
              <div className="font-semibold text-base text-fat">{scaledF ?? "—"}</div>
              <div className="text-text-muted">fat</div>
            </div>
          </div>
        )}

        <button
          onClick={handleSubmit}
          className="w-full bg-primary text-white py-2.5 rounded-lg font-medium hover:bg-primary-dark transition-colors"
        >
          Add to log
        </button>
      </div>
    </div>
  );
}
