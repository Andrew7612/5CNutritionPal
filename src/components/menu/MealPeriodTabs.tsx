"use client";

import type { MealPeriod } from "@/lib/types/nutrition";
import { MEAL_PERIOD_LABELS } from "@/lib/types/nutrition";

interface MealPeriodTabsProps {
  periods: MealPeriod[];
  selected: MealPeriod;
  onSelect: (p: MealPeriod) => void;
}

export default function MealPeriodTabs({ periods, selected, onSelect }: MealPeriodTabsProps) {
  return (
    <div className="flex gap-1 border-b border-border">
      {periods.map((p) => (
        <button
          key={p}
          onClick={() => onSelect(p)}
          className={`px-3 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
            selected === p
              ? "border-primary text-primary"
              : "border-transparent text-text-muted hover:text-text"
          }`}
        >
          {MEAL_PERIOD_LABELS[p]}
        </button>
      ))}
    </div>
  );
}
