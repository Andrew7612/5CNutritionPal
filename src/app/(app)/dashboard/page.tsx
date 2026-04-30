"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { DEMO_USER_ID } from "@/lib/constants";
import { todayString, formatDateDisplay } from "@/lib/utils/dates";
import { computeDailyTotals } from "@/lib/utils/macros";
import Card from "@/components/ui/Card";
import Spinner from "@/components/ui/Spinner";
import CalorieSummary from "@/components/dashboard/CalorieSummary";
import MacroProgressBar from "@/components/dashboard/MacroProgressBar";
import MealSection from "@/components/dashboard/MealSection";
import type { MealLogItem, UserGoals, MealPeriod } from "@/lib/types/nutrition";

const MEAL_SECTIONS: MealPeriod[] = ["breakfast", "lunch", "dinner", "snack"];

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

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (error) {
    return (
      <Card className="p-6 text-center m-4">
        <p className="text-red-500 font-medium mb-2">Connection Error</p>
        <p className="text-sm text-text-muted">{error}</p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="text-xl font-bold">Today</h1>
        <span className="text-sm text-text-muted">{formatDateDisplay(today)}</span>
      </div>

      <Card>
        <CalorieSummary consumed={totals.calories} target={goals?.calorieTarget ?? null} />
        <MacroProgressBar totals={totals} goals={goals} />
      </Card>

      <Card className="p-4">
        <div className="flex justify-between items-center mb-2">
          <h2 className="font-semibold">Meal Log</h2>
          <Link
            href="/menu"
            className="text-sm text-primary font-medium hover:underline"
          >
            + Add food
          </Link>
        </div>
        <div className="divide-y divide-border">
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

      {!goals && (
        <Card className="p-4 text-center">
          <p className="text-sm text-text-muted mb-2">Set your daily goals to track progress</p>
          <Link href="/settings" className="text-sm text-primary font-medium hover:underline">
            Set goals
          </Link>
        </Card>
      )}
    </div>
  );
}
