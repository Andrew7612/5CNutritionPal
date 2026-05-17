"use client";

import { motion } from "framer-motion";

interface CardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
}

export default function Card({ children, className = "", hover = false }: CardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      whileHover={hover ? { scale: 1.01, y: -2 } : undefined}
      className={`bg-card rounded-2xl border border-border shadow-[0_1px_3px_rgba(0,0,0,0.04)] ${
        hover ? "cursor-pointer transition-shadow hover:shadow-md" : ""
      } ${className}`}
    >
      {children}
    </motion.div>
  );
}
