"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { createClient } from "@/lib/supabase/client";
import { DEMO_USER_ID } from "@/lib/constants";
import { todayString, formatDateDisplay } from "@/lib/utils/dates";
import { computeDailyTotals } from "@/lib/utils/macros";
import Card from "@/components/ui/Card";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import CalorieSummary from "@/components/dashboard/CalorieSummary";
import MacroProgressBar from "@/components/dashboard/MacroProgressBar";
import MealSection from "@/components/dashboard/MealSection";
import type { MealLogItem, UserGoals, MealPeriod } from "@/lib/types/nutrition";

const MEAL_SECTIONS: MealPeriod[] = ["breakfast", "lunch", "dinner", "snack"];

const stagger = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.12 } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 16, filter: "blur(4px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { type: "spring" as const, stiffness: 200, damping: 25 } },
};

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function DashboardPage() {
  const [items, setItems] = useState<MealLogItem[]>([]);
  const [goals, setGoals] = useState<UserGoals | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();
  const today = todayString();

  useEffect(() => {
    let cancelled = false;

    async function fetchData() {
      try {
        const { data: goalsData } = await supabase
          .from("user_goals")
          .select("*")
          .eq("user_id", DEMO_USER_ID)
          .lte("effective_from", today)
          .order("effective_from", { ascending: false })
          .limit(1)
          .single();

        if (!cancelled && goalsData) {
          setGoals({
            id: goalsData.id,
            userId: goalsData.user_id,
            calorieTarget: goalsData.calorie_target,
            proteinGTarget: goalsData.protein_g_target,
            carbsGTarget: goalsData.carbs_g_target,
            fatGTarget: goalsData.fat_g_target,
            effectiveFrom: goalsData.effective_from,
          });
        }

        const { data: logData } = await supabase
          .from("meal_logs")
          .select("id")
          .eq("user_id", DEMO_USER_ID)
          .eq("date", today)
          .single();

        if (!cancelled && logData) {
          const { data: logItems } = await supabase
            .from("meal_log_items")
            .select("*")
            .eq("meal_log_id", logData.id)
            .order("logged_at", { ascending: true });

          if (!cancelled && logItems) {
            setItems(
              logItems.map((i) => ({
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
        }
      } catch (e) {
        if (!cancelled) {
          console.error("Dashboard fetch error:", e);
          setError("Could not connect to database. Check your Supabase configuration.");
        }
      }
      if (!cancelled) setLoading(false);
    }

    fetchData();
    return () => { cancelled = true; };
  }, [supabase, today]);

  async function handleDelete(itemId: string) {
    try {
      await supabase.from("meal_log_items").delete().eq("id", itemId);
      setItems((prev) => prev.filter((i) => i.id !== itemId));
    } catch (e) {
      console.error("Delete error:", e);
    }
  }

  function handleEdit(_: MealLogItem) {
    void _;
  }

  const totals = computeDailyTotals(items);

  if (loading) return <DashboardSkeleton />;

  if (error) {
    return (
      <Card className="p-6 text-center m-4">
        <p className="text-red-400 font-medium mb-2">Connection Error</p>
        <p className="text-sm text-text-muted">{error}</p>
      </Card>
    );
  }

  return (
    <motion.div
      className="space-y-5"
      variants={stagger}
      initial="hidden"
      animate="show"
    >
      {/* Header */}
      <motion.div variants={fadeUp} className="flex justify-between items-end">
        <div>
          <motion.p
            className="text-xs text-text-light font-semibold uppercase tracking-widest mb-1"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.1 }}
          >
            {formatDateDisplay(today)}
          </motion.p>
          <h1 className="text-2xl font-extrabold text-text tracking-tight">{getGreeting()} 👋</h1>
        </div>
      </motion.div>

      {/* Calorie + Macros Card */}
      <motion.div variants={fadeUp}>
        <Card glow>
          <CalorieSummary consumed={totals.calories} target={goals?.calorieTarget ?? null} />
          <div className="border-t border-black/[0.03]" />
          <MacroProgressBar totals={totals} goals={goals} />
        </Card>
      </motion.div>

      {/* Quick insight */}
      {items.length > 0 && (
        <motion.div variants={fadeUp}>
          <div className="flex items-center gap-3 px-1">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary/10 to-lavender/10 flex items-center justify-center text-xs">
              💡
            </div>
            <p className="text-xs text-text-muted leading-relaxed">
              You&apos;ve logged <span className="font-bold text-text">{items.length} item{items.length !== 1 ? "s" : ""}</span> today.
              {totals.proteinG > 0 && <> Your protein intake is <span className="font-bold text-protein">{Math.round(totals.proteinG)}g</span>.</>}
            </p>
          </div>
        </motion.div>
      )}

      {/* Meal Log */}
      <motion.div variants={fadeUp}>
        <Card className="p-5">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-bold text-base text-text">Meal Log</h2>
            <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}>
              <Link
                href="/menu"
                className="text-sm text-white font-semibold bg-gradient-to-r from-primary to-primary-light px-4 py-1.5 rounded-xl transition-all hover:shadow-md hover:shadow-primary/20 flex items-center gap-1.5"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                  <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                Add food
              </Link>
            </motion.div>
          </div>
          <div className="divide-y divide-black/[0.03]">
            {MEAL_SECTIONS.map((mp) => (
              <MealSection
                key={mp}
                mealPeriod={mp}
                items={items.filter((i) => i.mealPeriod === mp)}
                onEdit={handleEdit}
                onDelete={handleDelete}
              />
            ))}
          </div>
        </Card>
      </motion.div>

      {/* Goals CTA */}
      {!goals && (
        <motion.div variants={fadeUp}>
          <Card className="p-6 text-center relative overflow-hidden" glow>
            <div className="absolute inset-0 bg-gradient-to-br from-primary/[0.03] to-accent/[0.03]" />
            <div className="relative">
              <motion.div
                className="text-3xl mb-3"
                animate={{ y: [0, -3, 0] }}
                transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
              >
                🎯
              </motion.div>
              <p className="text-sm font-medium text-text mb-1">Set your daily nutrition goals</p>
              <p className="text-xs text-text-muted mb-4">Track your progress and stay on target</p>
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                <Link
                  href="/settings"
                  className="inline-flex items-center text-sm text-white font-semibold bg-gradient-to-r from-primary to-primary-light px-5 py-2 rounded-xl hover:shadow-md hover:shadow-primary/20 transition-all"
                >
                  Set goals →
                </Link>
              </motion.div>
            </div>
          </Card>
        </motion.div>
      )}
    </motion.div>
  );
}
