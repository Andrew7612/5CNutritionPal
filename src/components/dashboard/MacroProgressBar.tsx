"use client";

import { motion } from "framer-motion";
import AnimatedCounter from "@/components/ui/AnimatedCounter";
import type { DailyTotals, UserGoals } from "@/lib/types/nutrition";

interface MacroProgressBarProps {
  totals: DailyTotals;
  goals: UserGoals | null;
}

const macros = [
  {
    key: "proteinG" as const,
    label: "Protein",
    target: "proteinGTarget" as const,
    gradient: "from-[#5b8def] via-[#6d9cf3] to-[#93b5f7]",
    glowColor: "rgba(91,141,239,0.2)",
    textColor: "text-protein",
    bgColor: "bg-protein/5",
  },
  {
    key: "carbsG" as const,
    label: "Carbs",
    target: "carbsGTarget" as const,
    gradient: "from-[#f0a537] via-[#f3b555] to-[#f7cc7d]",
    glowColor: "rgba(240,165,55,0.2)",
    textColor: "text-carbs",
    bgColor: "bg-carbs/5",
  },
  {
    key: "fatG" as const,
    label: "Fat",
    target: "fatGTarget" as const,
    gradient: "from-[#e8705a] via-[#ee8672] to-[#f4a494]",
    glowColor: "rgba(232,112,90,0.2)",
    textColor: "text-fat",
    bgColor: "bg-fat/5",
  },
];

export default function MacroProgressBar({ totals, goals }: MacroProgressBarProps) {
  return (
    <div className="space-y-4 px-6 pb-6 pt-1">
      {macros.map((m, i) => {
        const value = totals[m.key];
        const max = goals?.[m.target] ?? 0;
        const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;

        return (
          <motion.div
            key={m.key}
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ type: "spring", stiffness: 200, damping: 25, delay: 0.4 + i * 0.12 }}
            className="space-y-2"
          >
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full bg-gradient-to-r ${m.gradient}`} />
                <span className="text-sm font-semibold text-text">{m.label}</span>
              </div>
              <span className="text-xs text-text-muted font-medium">
                <span className={`font-bold ${m.textColor}`}>
                  <AnimatedCounter value={Math.round(value)} className={m.textColor} duration={1} />g
                </span>
                {max > 0 && <span className="text-text-light"> / {Math.round(max)}g</span>}
              </span>
            </div>
            <div className="relative h-2.5 bg-black/[0.03] rounded-full overflow-hidden">
              <motion.div
                className={`absolute inset-y-0 left-0 rounded-full bg-gradient-to-r ${m.gradient}`}
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 1, ease: [0.34, 1.56, 0.64, 1], delay: 0.5 + i * 0.12 }}
                style={{ boxShadow: `0 0 12px ${m.glowColor}` }}
              />
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
