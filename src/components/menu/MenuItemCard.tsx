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
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: Math.min(index * 0.03, 0.3) }}
      className="flex items-start justify-between py-3.5 px-1 border-b border-border-light last:border-b-0 group"
    >
      <div className="flex-1 min-w-0 mr-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-semibold text-sm text-text">{item.name}</span>
          {n && <NutritionBadge sourceType={n.sourceType as NutritionSourceType} />}
        </div>
        {item.station && (
          <p className="text-xs text-text-light capitalize mt-0.5">{item.station}</p>
        )}
        {n && n.sourceType !== "unavailable" && (
          <div className="flex gap-3 mt-1.5">
            {n.calories != null && (
              <span className="text-xs font-medium text-text-muted">{n.calories} kcal</span>
            )}
            {n.proteinG != null && (
              <span className="text-xs font-medium text-protein">{n.proteinG}g P</span>
            )}
            {n.carbsG != null && (
              <span className="text-xs font-medium text-carbs">{n.carbsG}g C</span>
            )}
            {n.fatG != null && (
              <span className="text-xs font-medium text-fat">{n.fatG}g F</span>
            )}
          </div>
        )}
        {n && <p className="text-xs text-text-light mt-1">{n.servingLabel}</p>}
        {item.dietaryFlags.length > 0 && (
          <div className="flex gap-1 mt-1.5">
            {item.dietaryFlags.map((f) => (
              <span key={f} className="text-xs bg-accent/10 text-accent px-2 py-0.5 rounded-full font-medium">
                {f}
              </span>
            ))}
          </div>
        )}
      </div>
      <motion.button
        whileTap={{ scale: 0.93 }}
        onClick={() => onAdd(item)}
        className="flex-shrink-0 bg-primary text-white text-xs font-semibold px-4 py-2 rounded-xl hover:bg-primary-dark transition-colors shadow-sm"
      >
        + Add
      </motion.button>
    </motion.div>
  );
}
