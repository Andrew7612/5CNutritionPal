"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { MealLogItem, MealPeriod } from "@/lib/types/nutrition";
import { MEAL_PERIOD_LABELS } from "@/lib/types/nutrition";

const LOG_PERIODS: MealPeriod[] = ["breakfast", "lunch", "dinner", "snack"];
const QTY_OPTIONS = [0.5, 1, 1.5, 2, 2.5, 3];

interface EditLogItemModalProps {
  item: MealLogItem;
  onClose: () => void;
  onSave: (itemId: string, qty: number, mealPeriod: MealPeriod) => void;
}

export default function EditLogItemModal({ item, onClose, onSave }: EditLogItemModalProps) {
  const [qty, setQty] = useState(item.servingQty);
  const [meal, setMeal] = useState<MealPeriod>(item.mealPeriod);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/40 backdrop-blur-md z-50 flex items-end sm:items-center justify-center"
        onClick={onClose}
      >
        <motion.div
          initial={{ y: 100, opacity: 0, scale: 0.95 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 100, opacity: 0, scale: 0.95 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          className="glass-card-elevated w-full max-w-md rounded-t-3xl sm:rounded-3xl p-6 space-y-5"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex justify-between items-start">
            <h3 className="font-extrabold text-lg text-text tracking-tight">{item.itemName}</h3>
            <motion.button
              whileHover={{ scale: 1.1, rotate: 90 }}
              whileTap={{ scale: 0.9 }}
              onClick={onClose}
              className="text-text-light hover:text-text text-lg leading-none p-2 -mr-2 rounded-full hover:bg-black/[0.04] transition-colors"
            >
              ✕
            </motion.button>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-text-muted mb-2.5 uppercase tracking-widest">
              Servings
            </label>
            <div className="flex gap-2 flex-wrap">
              {QTY_OPTIONS.map((q) => (
                <motion.button
                  key={q}
                  onClick={() => setQty(q)}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.92 }}
                  className={`relative px-4 py-2 rounded-xl text-sm font-bold transition-all ${
                    qty === q
                      ? "text-white"
                      : "border border-black/[0.06] hover:border-primary/30 text-text bg-white/50"
                  }`}
                >
                  {qty === q && (
                    <motion.div
                      layoutId="editQtyPill"
                      className="absolute inset-0 bg-gradient-to-r from-primary to-primary-light rounded-xl shadow-sm shadow-primary/20"
                      transition={{ type: "spring", bounce: 0.2, duration: 0.5 }}
                    />
                  )}
                  <span className="relative z-10">{q}</span>
                </motion.button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-text-muted mb-2.5 uppercase tracking-widest">
              Meal
            </label>
            <div className="flex gap-2 flex-wrap">
              {LOG_PERIODS.map((p) => (
                <motion.button
                  key={p}
                  onClick={() => setMeal(p)}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.92 }}
                  className={`relative px-4 py-2 rounded-xl text-sm font-bold transition-all ${
                    meal === p
                      ? "text-white"
                      : "border border-black/[0.06] hover:border-primary/30 text-text bg-white/50"
                  }`}
                >
                  {meal === p && (
                    <motion.div
                      layoutId="editMealPill"
                      className="absolute inset-0 bg-gradient-to-r from-primary to-primary-light rounded-xl shadow-sm shadow-primary/20"
                      transition={{ type: "spring", bounce: 0.2, duration: 0.5 }}
                    />
                  )}
                  <span className="relative z-10">{MEAL_PERIOD_LABELS[p]}</span>
                </motion.button>
              ))}
            </div>
          </div>

          <motion.button
            onClick={() => onSave(item.id, qty, meal)}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.97 }}
            className="w-full bg-gradient-to-r from-primary to-primary-light text-white py-3.5 rounded-xl font-bold text-sm hover:shadow-lg hover:shadow-primary/25 transition-all"
          >
            Save changes
          </motion.button>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
