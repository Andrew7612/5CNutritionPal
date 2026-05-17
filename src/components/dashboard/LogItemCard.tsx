"use client";

import { motion } from "framer-motion";
import NutritionBadge from "@/components/ui/Badge";
import type { MealLogItem, NutritionSourceType } from "@/lib/types/nutrition";

interface LogItemCardProps {
  item: MealLogItem;
  onEdit: (item: MealLogItem) => void;
  onDelete: (itemId: string) => void;
}

const itemVariant = {
  hidden: { opacity: 0, x: -10 },
  show: { opacity: 1, x: 0, transition: { type: "spring" as const, stiffness: 300, damping: 30 } },
};

export default function LogItemCard({ item, onEdit, onDelete }: LogItemCardProps) {
  const totalCal = item.calories != null ? Math.round(item.calories * item.servingQty) : null;

  return (
    <motion.div
      variants={itemVariant}
      whileHover={{ x: 2, backgroundColor: "rgba(0,0,0,0.01)" }}
      className="flex items-center justify-between py-2.5 px-2 -mx-2 rounded-xl group transition-colors"
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-sm truncate text-text">{item.itemName}</span>
          <NutritionBadge sourceType={item.sourceType as NutritionSourceType} />
        </div>
        <p className="text-[11px] text-text-muted mt-0.5">
          {item.servingQty} &times; {item.servingLabel}
          {totalCal != null && <span className="ml-2 font-bold text-text/70">{totalCal} kcal</span>}
        </p>
      </div>
      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-all duration-200">
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => onEdit(item)}
          className="text-[11px] px-2.5 py-1 rounded-lg hover:bg-black/[0.04] text-text-muted font-medium transition-colors"
        >
          Edit
        </motion.button>
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => onDelete(item.id)}
          className="text-[11px] px-2.5 py-1 rounded-lg hover:bg-red-50 text-red-400 font-medium transition-colors"
        >
          Remove
        </motion.button>
      </div>
    </motion.div>
  );
}
