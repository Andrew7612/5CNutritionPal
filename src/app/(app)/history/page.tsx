"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { DEMO_USER_ID } from "@/lib/constants";
import { todayString, addDays, formatDateDisplay } from "@/lib/utils/dates";
import { computeDailyTotals } from "@/lib/utils/macros";
import Card from "@/components/ui/Card";
import Spinner from "@/components/ui/Spinner";
import MealSection from "@/components/dashboard/MealSection";
import EditLogItemModal from "@/components/log/EditLogItemModal";
import type { MealLogItem, MealPeriod } from "@/lib/types/nutrition";

const MEAL_SECTIONS: MealPeriod[] = ["breakfast", "lunch", "dinner", "snack"];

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
    <div className="space-y-4">
      <h1 className="text-xl font-bold">History</h1>

      <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-4 px-4 scrollbar-hide">
        {dates.map((d) => (
          <button
            key={d}
            onClick={() => setSelectedDate(d)}
            className={`flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
              d === selectedDate
                ? "bg-primary text-white border-primary"
                : "bg-card border-border text-text hover:border-primary/40"
            }`}
          >
            {formatDateDisplay(d)}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : items.length === 0 ? (
        <Card className="p-6 text-center">
          <p className="text-sm text-text-muted">No log for {formatDateDisplay(selectedDate)}</p>
        </Card>
      ) : (
        <>
          <Card className="p-4">
            <div className="grid grid-cols-4 text-center text-xs">
              <div>
                <div className="text-lg font-bold">{Math.round(totals.calories)}</div>
                <div className="text-text-muted">kcal</div>
              </div>
              <div>
                <div className="text-lg font-bold text-protein">{Math.round(totals.proteinG)}g</div>
                <div className="text-text-muted">protein</div>
              </div>
              <div>
                <div className="text-lg font-bold text-carbs">{Math.round(totals.carbsG)}g</div>
                <div className="text-text-muted">carbs</div>
              </div>
              <div>
                <div className="text-lg font-bold text-fat">{Math.round(totals.fatG)}g</div>
                <div className="text-text-muted">fat</div>
              </div>
            </div>
          </Card>

          <Card className="p-4">
            <div className="divide-y divide-border">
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
        </>
      )}

      {editItem && (
        <EditLogItemModal
          item={editItem}
          onClose={() => setEditItem(null)}
          onSave={handleSaveEdit}
        />
      )}
    </div>
  );
}
