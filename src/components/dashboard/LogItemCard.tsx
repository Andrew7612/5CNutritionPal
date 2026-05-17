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
  hidden: { opacity: 0, x: -8 },
  show: { opacity: 1, x: 0 },
};

export default function LogItemCard({ item, onEdit, onDelete }: LogItemCardProps) {
  const totalCal = item.calories != null ? Math.round(item.calories * item.servingQty) : null;

  return (
    <motion.div
      variants={itemVariant}
      className="flex items-center justify-between py-2.5 px-1 group"
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-medium text-sm truncate text-text">{item.itemName}</span>
          <NutritionBadge sourceType={item.sourceType as NutritionSourceType} />
        </div>
        <p className="text-xs text-text-muted mt-0.5">
          {item.servingQty} &times; {item.servingLabel}
          {totalCal != null && <span className="ml-2 font-medium">{totalCal} kcal</span>}
        </p>
      </div>
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={() => onEdit(item)}
          className="text-xs px-2 py-1 rounded-lg hover:bg-bg-warm text-text-muted transition-colors"
        >
          Edit
        </button>
        <button
          onClick={() => onDelete(item.id)}
          className="text-xs px-2 py-1 rounded-lg hover:bg-red-50 text-red-400 transition-colors"
        >
          Remove
        </button>
      </div>
    </motion.div>
  );
}
