"use client";

import { motion } from "framer-motion";
import { progressPercent } from "@/lib/utils/macros";
import AnimatedCounter from "@/components/ui/AnimatedCounter";

interface CalorieSummaryProps {
  consumed: number;
  target: number | null;
}

export default function CalorieSummary({ consumed, target }: CalorieSummaryProps) {
  const pct = progressPercent(consumed, target);
  const remaining = target ? Math.max(target - consumed, 0) : null;
  const circumference = 2 * Math.PI * 52;
  const strokeDashoffset = circumference - (pct / 100) * circumference;
  const goalReached = target != null && consumed >= target;

  return (
    <div className="flex flex-col items-center py-8 relative">
      {/* Ambient glow behind ring */}
      <motion.div
        className="absolute w-48 h-48 rounded-full"
        style={{ background: "radial-gradient(circle, rgba(79,70,229,0.08) 0%, transparent 70%)" }}
        animate={{ scale: [1, 1.05, 1], opacity: [0.6, 1, 0.6] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
      />

      <div className="relative w-44 h-44">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
          {/* Background track */}
          <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(0,0,0,0.03)" strokeWidth="8" />
          {/* Glow layer */}
          <defs>
            <linearGradient id="calorieGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#4f46e5" />
              <stop offset="50%" stopColor="#6366f1" />
              <stop offset="100%" stopColor="#6b8f71" />
            </linearGradient>
            <filter id="glow">
              <feGaussianBlur stdDeviation="3" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          {/* Glow behind the arc */}
          <motion.circle
            cx="60" cy="60" r="52" fill="none"
            stroke="url(#calorieGrad)" strokeWidth="12" strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1.5, ease: [0.34, 1.56, 0.64, 1], delay: 0.3 }}
            opacity={0.15}
            filter="url(#glow)"
          />
          {/* Main arc */}
          <motion.circle
            cx="60" cy="60" r="52" fill="none"
            stroke="url(#calorieGrad)" strokeWidth="8" strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1.5, ease: [0.34, 1.56, 0.64, 1], delay: 0.3 }}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <AnimatedCounter
            value={Math.round(consumed)}
            className="text-3xl font-extrabold text-text tracking-tight"
            duration={1.5}
          />
          <span className="text-[11px] text-text-muted font-semibold uppercase tracking-widest mt-0.5">kcal</span>
        </div>
      </div>

      <motion.div
        className="mt-4 text-center"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
      >
        {target ? (
          goalReached ? (
            <motion.p
              className="text-sm font-semibold text-accent"
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              ✨ Goal reached!
            </motion.p>
          ) : (
            <p className="text-sm text-text-muted font-medium">
              <span className="font-bold text-text">{Math.round(remaining ?? 0)}</span> kcal remaining
            </p>
          )
        ) : (
          <p className="text-xs text-text-light">No calorie goal set</p>
        )}
      </motion.div>
    </div>
  );
}
