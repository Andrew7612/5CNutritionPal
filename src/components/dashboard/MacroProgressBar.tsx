"use client";

import { motion } from "framer-motion";
import type { DailyTotals, UserGoals } from "@/lib/types/nutrition";

interface MacroProgressBarProps {
  totals: DailyTotals;
  goals: UserGoals | null;
}

const macros = [
  { key: "proteinG" as const, label: "Protein", target: "proteinGTarget" as const, gradient: "from-[#5b8def] to-[#7ba4f5]", textColor: "text-protein" },
  { key: "carbsG" as const, label: "Carbs", target: "carbsGTarget" as const, gradient: "from-[#f0a537] to-[#f5c06b]", textColor: "text-carbs" },
  { key: "fatG" as const, label: "Fat", target: "fatGTarget" as const, gradient: "from-[#e8705a] to-[#f09484]", textColor: "text-fat" },
];

export default function MacroProgressBar({ totals, goals }: MacroProgressBarProps) {
  return (
    <div className="space-y-4 p-5 pt-2">
      {macros.map((m, i) => {
        const value = totals[m.key];
        const max = goals?.[m.target] ?? 0;
        const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;

        return (
          <div key={m.key} className="space-y-1.5">
            <div className="flex justify-between text-sm">
              <span className="font-medium text-text">{m.label}</span>
              <span className="text-text-muted text-xs">
                <span className={`font-semibold ${m.textColor}`}>{Math.round(value)}g</span>
                {max > 0 && <span> / {Math.round(max)}g</span>}
              </span>
            </div>
            <div className="h-2 bg-bg-warm rounded-full overflow-hidden">
              <motion.div
                className={`h-full rounded-full bg-gradient-to-r ${m.gradient}`}
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.8, ease: "easeOut", delay: 0.3 + i * 0.1 }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
