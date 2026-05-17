"use client";

import { motion } from "framer-motion";
import NutritionBadge from "@/components/ui/Badge";
import type { MenuItem, NutritionSourceType } from "@/lib/types/nutrition";

interface MenuItemCardProps {
  item: MenuItem;
  onAdd: (item: MenuItem) => void;
  index?: number;
}

export default function MenuItemCard({ item, onAdd, index = 0 }: MenuItemCardProps) {
  const n = item.nutrition;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 30, delay: Math.min(index * 0.04, 0.4) }}
      whileHover={{ backgroundColor: "rgba(0,0,0,0.01)" }}
      className="flex items-start justify-between py-4 px-3 -mx-3 border-b border-black/[0.03] last:border-b-0 rounded-xl group transition-colors"
    >
      <div className="flex-1 min-w-0 mr-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-bold text-sm text-text">{item.name}</span>
          {n && <NutritionBadge sourceType={n.sourceType as NutritionSourceType} />}
        </div>
        {item.station && (
          <p className="text-[11px] text-text-light capitalize mt-0.5">{item.station}</p>
        )}
        {n && n.sourceType !== "unavailable" && (
          <div className="flex gap-3 mt-2">
            {n.calories != null && (
              <span className="text-[11px] font-bold text-text-muted bg-black/[0.03] px-2 py-0.5 rounded-md">{n.calories} kcal</span>
            )}
            {n.proteinG != null && (
              <span className="text-[11px] font-bold text-protein/80">{n.proteinG}g P</span>
            )}
            {n.carbsG != null && (
              <span className="text-[11px] font-bold text-carbs/80">{n.carbsG}g C</span>
            )}
            {n.fatG != null && (
              <span className="text-[11px] font-bold text-fat/80">{n.fatG}g F</span>
            )}
          </div>
        )}
        {n && <p className="text-[10px] text-text-light mt-1.5">{n.servingLabel}</p>}
        {item.dietaryFlags.length > 0 && (
          <div className="flex gap-1 mt-2">
            {item.dietaryFlags.map((f) => (
              <span key={f} className="text-[10px] bg-accent/8 text-accent px-2 py-0.5 rounded-full font-semibold">
                {f}
              </span>
            ))}
          </div>
        )}
      </div>
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.92 }}
        onClick={() => onAdd(item)}
        className="flex-shrink-0 bg-gradient-to-r from-primary to-primary-light text-white text-xs font-bold px-4 py-2 rounded-xl shadow-sm shadow-primary/20 hover:shadow-md hover:shadow-primary/30 transition-shadow"
      >
        + Add
      </motion.button>
    </motion.div>
  );
}
