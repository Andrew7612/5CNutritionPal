"use client";

import ProgressBar from "@/components/ui/ProgressBar";
import type { DailyTotals, UserGoals } from "@/lib/types/nutrition";

interface MacroProgressBarProps {
  totals: DailyTotals;
  goals: UserGoals | null;
}

export default function MacroProgressBar({ totals, goals }: MacroProgressBarProps) {
  return (
    <div className="space-y-3 p-4">
      <ProgressBar
        label="Protein"
        value={totals.proteinG}
        max={goals?.proteinGTarget ?? 0}
        color="bg-protein"
      />
      <ProgressBar
        label="Carbs"
        value={totals.carbsG}
        max={goals?.carbsGTarget ?? 0}
        color="bg-carbs"
      />
      <ProgressBar
        label="Fat"
        value={totals.fatG}
        max={goals?.fatGTarget ?? 0}
        color="bg-fat"
      />
    </div>
  );
}
