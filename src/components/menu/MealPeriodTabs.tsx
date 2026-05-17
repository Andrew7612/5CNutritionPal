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
    <div className="flex gap-1 bg-bg-warm rounded-xl p-1">
      {periods.map((p) => {
        const active = selected === p;
        return (
          <button
            key={p}
            onClick={() => onSelect(p)}
            className={`relative flex-1 px-3 py-2 text-sm font-medium transition-colors rounded-lg ${
              active ? "text-text" : "text-text-muted hover:text-text"
            }`}
          >
            {active && (
              <motion.div
                layoutId="mealTab"
                className="absolute inset-0 bg-card rounded-lg shadow-sm"
                transition={{ type: "spring", bounce: 0.15, duration: 0.4 }}
              />
            )}
            <span className="relative z-10">{MEAL_PERIOD_LABELS[p]}</span>
          </button>
        );
      })}
    </div>
  );
}
