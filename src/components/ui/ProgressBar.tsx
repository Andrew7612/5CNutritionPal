"use client";

import { motion } from "framer-motion";

interface ProgressBarProps {
  value: number;
  max: number;
  color?: string;
  label: string;
  unit?: string;
  showValues?: boolean;
}

export default function ProgressBar({
  value,
  max,
  color = "bg-primary",
  label,
  unit = "g",
  showValues = true,
}: ProgressBarProps) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;

  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-sm">
        <span className="font-medium text-text">{label}</span>
        {showValues && (
          <span className="text-text-muted text-xs">
            {Math.round(value)}{unit} / {Math.round(max)}{unit}
          </span>
        )}
      </div>
      <div className="h-2 bg-bg-warm rounded-full overflow-hidden">
        <motion.div
          className={`h-full rounded-full ${color}`}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
      </div>
    </div>
  );
}
