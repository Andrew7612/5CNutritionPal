"use client";

import { motion } from "framer-motion";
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
    <div className="flex flex-col items-center py-6">
      <div className="relative w-40 h-40">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
          <circle cx="60" cy="60" r="54" fill="none" stroke="#f0ede8" strokeWidth="10" />
          <defs>
            <linearGradient id="calorieGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#4f46e5" />
              <stop offset="100%" stopColor="#6b8f71" />
            </linearGradient>
          </defs>
          <motion.circle
            cx="60"
            cy="60"
            r="54"
            fill="none"
            stroke="url(#calorieGrad)"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1.2, ease: "easeOut", delay: 0.2 }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.span
            className="text-3xl font-bold text-text"
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.4 }}
          >
            {Math.round(consumed)}
          </motion.span>
          <span className="text-xs text-text-muted font-medium">kcal</span>
        </div>
      </div>
      <motion.p
        className="text-sm text-text-muted mt-3 font-medium"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
      >
        {target
          ? remaining != null && remaining > 0
            ? `${Math.round(remaining)} kcal remaining`
            : "Goal reached!"
          : "No calorie goal set"}
      </motion.p>
    </div>
  );
}
