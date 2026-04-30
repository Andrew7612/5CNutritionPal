"use client";

import { progressPercent } from "@/lib/utils/macros";

interface CalorieSummaryProps {
  consumed: number;
  target: number | null;
}

export default function CalorieSummary({ consumed, target }: CalorieSummaryProps) {
  const pct = progressPercent(consumed, target);
  const remaining = target ? Math.max(target - consumed, 0) : null;
  const circumference = 2 * Math.PI * 54;
  const strokeDashoffset = circumference - (pct / 100) * circumference;

  return (
    <div className="flex flex-col items-center py-4">
      <div className="relative w-36 h-36">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
          <circle cx="60" cy="60" r="54" fill="none" stroke="#e2e8f0" strokeWidth="8" />
          <circle
            cx="60"
            cy="60"
            r="54"
            fill="none"
            stroke="#6366f1"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className="transition-all duration-700"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold">{Math.round(consumed)}</span>
          <span className="text-xs text-text-muted">kcal</span>
        </div>
      </div>
      {target ? (
        <p className="text-sm text-text-muted mt-2">
          {remaining != null && remaining > 0
            ? `${Math.round(remaining)} kcal remaining`
            : "Goal reached!"}
        </p>
      ) : (
        <p className="text-sm text-text-muted mt-2">No calorie goal set</p>
      )}
    </div>
  );
}
