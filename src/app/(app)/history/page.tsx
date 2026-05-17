"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { createClient } from "@/lib/supabase/client";
import { DEMO_USER_ID } from "@/lib/constants";
import { todayString, addDays, formatDateDisplay } from "@/lib/utils/dates";
import { computeDailyTotals } from "@/lib/utils/macros";
import Card from "@/components/ui/Card";
import { CardSkeleton } from "@/components/ui/Skeleton";
import MealSection from "@/components/dashboard/MealSection";
import EditLogItemModal from "@/components/log/EditLogItemModal";
import type { MealLogItem, MealPeriod } from "@/lib/types/nutrition";

const MEAL_SECTIONS: MealPeriod[] = ["breakfast", "lunch", "dinner", "snack"];

const stagger = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.1 } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 16, filter: "blur(4px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { type: "spring" as const, stiffness: 200, damping: 25 } },
};

export default function HistoryPage() {
  const [selectedDate, setSelectedDate] = useState(addDays(todayString(), -1));
  const [items, setItems] = useState<MealLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editItem, setEditItem] = useState<MealLogItem | null>(null);
  const supabase = createClient();

  useEffect(() => {
    let cancelled = false;

    async function fetchLog() {
      setLoading(true);
      try {
        const { data: log } = await supabase
          .from("meal_logs")
          .select("id")
          .eq("user_id", DEMO_USER_ID)
          .eq("date", selectedDate)
          .single();

        if (cancelled) return;
        if (!log) {
          setItems([]);
          setLoading(false);
          return;
        }

        const { data: logItems } = await supabase
          .from("meal_log_items")
          .select("*")
          .eq("meal_log_id", log.id)
          .order("logged_at", { ascending: true });

        if (!cancelled) {
          setItems(
            (logItems ?? []).map((i) => ({
              id: i.id,
              mealLogId: i.meal_log_id,
              menuItemId: i.menu_item_id,
              mealPeriod: i.meal_period as MealPeriod,
              itemName: i.item_name,
              servingLabel: i.serving_label,
              servingQty: Number(i.serving_qty),
              calories: i.calories != null ? Number(i.calories) : null,
              proteinG: i.protein_g != null ? Number(i.protein_g) : null,
              carbsG: i.carbs_g != null ? Number(i.carbs_g) : null,
              fatG: i.fat_g != null ? Number(i.fat_g) : null,
              sourceType: i.source_type as MealLogItem["sourceType"],
              loggedAt: i.logged_at,
            }))
          );
        }
      } catch (e) {
        console.error("History fetch error:", e);
        if (!cancelled) setItems([]);
      }
      if (!cancelled) setLoading(false);
    }

    fetchLog();
    return () => { cancelled = true; };
  }, [selectedDate, supabase]);

  async function handleDelete(itemId: string) {
    try {
      await supabase.from("meal_log_items").delete().eq("id", itemId);
      setItems((prev) => prev.filter((i) => i.id !== itemId));
    } catch (e) {
      console.error("Delete error:", e);
    }
  }

  async function handleSaveEdit(itemId: string, qty: number, mealPeriod: MealPeriod) {
    try {
      await supabase
        .from("meal_log_items")
        .update({ serving_qty: qty, meal_period: mealPeriod })
        .eq("id", itemId);

      setItems((prev) =>
        prev.map((i) =>
          i.id === itemId ? { ...i, servingQty: qty, mealPeriod } : i
        )
      );
      setEditItem(null);
    } catch (e) {
      console.error("Edit error:", e);
    }
  }

  const totals = computeDailyTotals(items);
  const dates = Array.from({ length: 7 }, (_, i) => addDays(todayString(), -(i + 1)));

  return (
    <motion.div
      className="space-y-4"
      variants={stagger}
      initial="hidden"
      animate="show"
    >
      <motion.div variants={fadeUp}>
        <p className="text-xs text-text-light font-semibold uppercase tracking-widest mb-1">Past Logs</p>
        <h1 className="text-2xl font-extrabold text-text tracking-tight">History</h1>
      </motion.div>

      <motion.div variants={fadeUp} className="flex gap-1.5 overflow-x-auto pb-1 -mx-4 px-4 scrollbar-hide">
        {dates.map((d) => {
          const active = d === selectedDate;
          return (
            <motion.button
              key={d}
              onClick={() => setSelectedDate(d)}
              whileTap={{ scale: 0.95 }}
              className={`relative flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                active
                  ? "text-white"
                  : "text-text-muted hover:text-text"
              }`}
            >
              {active && (
                <motion.div
                  layoutId="historyDatePill"
                  className="absolute inset-0 bg-gradient-to-r from-primary to-primary-light rounded-full shadow-sm shadow-primary/20"
                  transition={{ type: "spring", bounce: 0.2, duration: 0.5 }}
                />
              )}
              <span className="relative z-10">{formatDateDisplay(d)}</span>
            </motion.button>
          );
        })}
      </motion.div>

      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-3"
          >
            <CardSkeleton />
            <CardSkeleton />
          </motion.div>
        ) : items.length === 0 ? (
          <motion.div
            key="empty"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            <Card className="p-8 text-center">
              <div className="text-4xl mb-3">📋</div>
              <p className="text-sm font-medium text-text mb-1">No log for this day</p>
              <p className="text-xs text-text-muted">
                {formatDateDisplay(selectedDate)}
              </p>
            </Card>
          </motion.div>
        ) : (
          <motion.div
            key={selectedDate}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-3"
          >
            <Card className="p-6" glow>
              <div className="grid grid-cols-4 text-center gap-3">
                <div>
                  <div className="text-2xl font-extrabold text-text tracking-tight">{Math.round(totals.calories)}</div>
                  <div className="text-[10px] text-text-muted font-semibold uppercase tracking-wider mt-0.5">kcal</div>
                </div>
                <div>
                  <div className="text-2xl font-extrabold text-protein tracking-tight">{Math.round(totals.proteinG)}g</div>
                  <div className="text-[10px] text-text-muted font-semibold uppercase tracking-wider mt-0.5">protein</div>
                </div>
                <div>
                  <div className="text-2xl font-extrabold text-carbs tracking-tight">{Math.round(totals.carbsG)}g</div>
                  <div className="text-[10px] text-text-muted font-semibold uppercase tracking-wider mt-0.5">carbs</div>
                </div>
                <div>
                  <div className="text-2xl font-extrabold text-fat tracking-tight">{Math.round(totals.fatG)}g</div>
                  <div className="text-[10px] text-text-muted font-semibold uppercase tracking-wider mt-0.5">fat</div>
                </div>
              </div>
            </Card>

            <Card className="p-5">
              <div className="divide-y divide-border-light">
                {MEAL_SECTIONS.map((mp) => {
                  const sectionItems = items.filter((i) => i.mealPeriod === mp);
                  if (sectionItems.length === 0) return null;
                  return (
                    <MealSection
                      key={mp}
                      mealPeriod={mp}
                      items={sectionItems}
                      onEdit={setEditItem}
                      onDelete={handleDelete}
                    />
                  );
                })}
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {editItem && (
        <EditLogItemModal
          item={editItem}
          onClose={() => setEditItem(null)}
          onSave={handleSaveEdit}
        />
      )}
    </motion.div>
  );
}
