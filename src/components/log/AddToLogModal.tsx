"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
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
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center"
        onClick={onClose}
      >
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: "spring", bounce: 0.15 }}
          className="bg-card w-full max-w-md rounded-t-3xl sm:rounded-3xl p-6 space-y-5 max-h-[85vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex justify-between items-start">
            <div>
              <h3 className="font-bold text-lg text-text">{item.name}</h3>
              {item.station && (
                <p className="text-sm text-text-muted capitalize">{item.station}</p>
              )}
            </div>
            <button onClick={onClose} className="text-text-light hover:text-text text-xl leading-none p-1 -mr-1">
              ✕
            </button>
          </div>

          {n && (
            <div className="flex items-center gap-2">
              <NutritionBadge sourceType={n.sourceType} />
              <span className="text-xs text-text-muted">{n.servingLabel}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-text-muted mb-2 uppercase tracking-wide">
              Servings
            </label>
            <div className="flex gap-2 flex-wrap">
              {QTY_OPTIONS.map((q) => (
                <motion.button
                  key={q}
                  onClick={() => setQty(q)}
                  whileTap={{ scale: 0.95 }}
                  className={`relative px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                    qty === q
                      ? "text-white"
                      : "border border-border hover:border-primary/30 text-text"
                  }`}
                >
                  {qty === q && (
                    <motion.div
                      layoutId="qtyPill"
                      className="absolute inset-0 bg-primary rounded-xl"
                      transition={{ type: "spring", bounce: 0.15, duration: 0.4 }}
                    />
                  )}
                  <span className="relative z-10">{q}</span>
                </motion.button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-text-muted mb-2 uppercase tracking-wide">
              Meal
            </label>
            <div className="flex gap-2 flex-wrap">
              {LOG_PERIODS.map((p) => (
                <motion.button
                  key={p}
                  onClick={() => setMeal(p)}
                  whileTap={{ scale: 0.95 }}
                  className={`relative px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                    meal === p
                      ? "text-white"
                      : "border border-border hover:border-primary/30 text-text"
                  }`}
                >
                  {meal === p && (
                    <motion.div
                      layoutId="mealPill"
                      className="absolute inset-0 bg-primary rounded-xl"
                      transition={{ type: "spring", bounce: 0.15, duration: 0.4 }}
                    />
                  )}
                  <span className="relative z-10">{MEAL_PERIOD_LABELS[p]}</span>
                </motion.button>
              ))}
            </div>
          </div>

          {n && n.sourceType !== "unavailable" && (
            <div className="bg-bg-warm rounded-2xl p-4 grid grid-cols-4 gap-2 text-center">
              <div>
                <div className="font-bold text-lg text-text">{scaledCal ?? "—"}</div>
                <div className="text-xs text-text-muted font-medium">kcal</div>
              </div>
              <div>
                <div className="font-bold text-lg text-protein">{scaledP ?? "—"}</div>
                <div className="text-xs text-text-muted font-medium">protein</div>
              </div>
              <div>
                <div className="font-bold text-lg text-carbs">{scaledC ?? "—"}</div>
                <div className="text-xs text-text-muted font-medium">carbs</div>
              </div>
              <div>
                <div className="font-bold text-lg text-fat">{scaledF ?? "—"}</div>
                <div className="text-xs text-text-muted font-medium">fat</div>
              </div>
            </div>
          )}

          <motion.button
            onClick={handleSubmit}
            whileTap={{ scale: 0.98 }}
            className="w-full bg-primary text-white py-3 rounded-xl font-semibold text-sm hover:bg-primary-dark transition-colors shadow-sm"
          >
            Add to log
          </motion.button>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
