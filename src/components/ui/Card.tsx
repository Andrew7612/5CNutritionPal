"use client";

import { motion } from "framer-motion";

interface CardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  glow?: boolean;
}

export default function Card({ children, className = "", hover = false, glow = false }: CardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      whileHover={hover ? { scale: 1.015, y: -3, transition: { type: "spring", stiffness: 400, damping: 25 } } : undefined}
      className={`relative rounded-2xl glass-card ${
        hover ? "cursor-pointer" : ""
      } ${glow ? "ring-1 ring-primary/5" : ""} ${className}`}
    >
      {glow && (
        <div className="absolute -inset-px rounded-2xl bg-gradient-to-br from-primary/5 via-transparent to-accent/5 -z-10 blur-sm" />
      )}
      {children}
    </motion.div>
  );
}
