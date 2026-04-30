"use client";

import { useState } from "react";
import type { MealLogItem, MealPeriod } from "@/lib/types/nutrition";
import { MEAL_PERIOD_LABELS } from "@/lib/types/nutrition";

const LOG_PERIODS: MealPeriod[] = ["breakfast", "lunch", "dinner", "snack"];
const QTY_OPTIONS = [0.5, 1, 1.5, 2, 2.5, 3];

interface EditLogItemModalProps {
  item: MealLogItem;
  onClose: () => void;
  onSave: (itemId: string, qty: number, mealPeriod: MealPeriod) => void;
}

export default function EditLogItemModal({ item, onClose, onSave }: EditLogItemModalProps) {
  const [qty, setQty] = useState(item.servingQty);
  const [meal, setMeal] = useState<MealPeriod>(item.mealPeriod);

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-end sm:items-center justify-center">
      <div className="bg-card w-full max-w-md rounded-t-2xl sm:rounded-2xl p-5 space-y-4">
        <div className="flex justify-between items-start">
          <h3 className="font-semibold text-lg">{item.itemName}</h3>
          <button onClick={onClose} className="text-text-muted hover:text-text text-xl leading-none">&times;</button>
        </div>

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

        <button
          onClick={() => onSave(item.id, qty, meal)}
          className="w-full bg-primary text-white py-2.5 rounded-lg font-medium hover:bg-primary-dark transition-colors"
        >
          Save changes
        </button>
      </div>
    </div>
  );
}
