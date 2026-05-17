"use client";

import { motion } from "framer-motion";
import type { MealPeriod } from "@/lib/types/nutrition";
import { MEAL_PERIOD_LABELS } from "@/lib/types/nutrition";

interface MealPeriodTabsProps {
  periods: MealPeriod[];
  selected: MealPeriod;
  onSelect: (p: MealPeriod) => void;
}

export default function MealPeriodTabs({ periods, selected, onSelect }: MealPeriodTabsProps) {
  return (
    <div className="flex gap-0.5 glass-card rounded-xl p-1">
      {periods.map((p) => {
        const active = selected === p;
        return (
          <motion.button
            key={p}
            onClick={() => onSelect(p)}
            whileTap={{ scale: 0.96 }}
            className={`relative flex-1 px-3 py-2 text-sm font-semibold transition-colors rounded-lg ${
              active ? "text-text" : "text-text-muted hover:text-text"
            }`}
          >
            {active && (
              <motion.div
                layoutId="mealTab"
                className="absolute inset-0 bg-white rounded-lg shadow-sm"
                style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
                transition={{ type: "spring", bounce: 0.15, duration: 0.5 }}
              />
            )}
            <span className="relative z-10">{MEAL_PERIOD_LABELS[p]}</span>
          </motion.button>
        );
      })}
    </div>
  );
}
