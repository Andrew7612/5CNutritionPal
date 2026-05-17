"use client";

import { motion } from "framer-motion";
import type { MealLogItem, MealPeriod } from "@/lib/types/nutrition";
import { MEAL_PERIOD_LABELS } from "@/lib/types/nutrition";
import LogItemCard from "./LogItemCard";

const MEAL_ICONS: Record<MealPeriod, string> = {
  breakfast: "🌅",
  brunch: "🥞",
  lunch: "☀️",
  dinner: "🌙",
  snack: "🍎",
  late_night: "🌃",
};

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
      <div className="flex justify-between items-center mb-2">
        <div className="flex items-center gap-2">
          <span className="text-sm">{MEAL_ICONS[mealPeriod] ?? "🍽"}</span>
          <h3 className="font-semibold text-sm text-text">{MEAL_PERIOD_LABELS[mealPeriod]}</h3>
        </div>
        {items.length > 0 && (
          <span className="text-xs text-text-muted font-medium bg-bg-warm px-2 py-0.5 rounded-full">
            {Math.round(sectionCal)} kcal
          </span>
        )}
      </div>
      {items.length === 0 ? (
        <p className="text-xs text-text-light italic py-1.5 pl-7">No items logged</p>
      ) : (
        <motion.div
          className="divide-y divide-border-light"
          initial="hidden"
          animate="show"
          variants={{
            show: { transition: { staggerChildren: 0.05 } },
          }}
        >
          {items.map((item) => (
            <LogItemCard key={item.id} item={item} onEdit={onEdit} onDelete={onDelete} />
          ))}
        </motion.div>
      )}
    </div>
  );
}
