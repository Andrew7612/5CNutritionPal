"use client";

import { motion, AnimatePresence } from "framer-motion";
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
  const sectionCal = items.reduce((sum, i) => sum + (i.calories ?? 0) * i.servingQty, 0);

  return (
    <div className="py-3.5 first:pt-0 last:pb-0">
      <div className="flex justify-between items-center mb-2.5">
        <div className="flex items-center gap-2.5">
          <motion.span
            className="text-sm"
            animate={{ rotate: [0, -5, 5, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay: Math.random() * 2 }}
          >
            {MEAL_ICONS[mealPeriod] ?? "🍽"}
          </motion.span>
          <h3 className="font-bold text-sm text-text">{MEAL_PERIOD_LABELS[mealPeriod]}</h3>
        </div>
        <AnimatePresence>
          {items.length > 0 && (
            <motion.span
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-[11px] text-text-muted font-semibold bg-black/[0.03] px-2.5 py-1 rounded-lg"
            >
              {Math.round(sectionCal)} kcal
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      {items.length === 0 ? (
        <p className="text-[11px] text-text-light pl-8 py-1">No items logged</p>
      ) : (
        <motion.div
          className="space-y-0.5"
          initial="hidden"
          animate="show"
          variants={{ show: { transition: { staggerChildren: 0.04 } } }}
        >
          {items.map((item) => (
            <LogItemCard key={item.id} item={item} onEdit={onEdit} onDelete={onDelete} />
          ))}
        </motion.div>
      )}
    </div>
  );
}
