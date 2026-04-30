"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { DEMO_USER_ID } from "@/lib/constants";
import { todayString } from "@/lib/utils/dates";
import Card from "@/components/ui/Card";
import Spinner from "@/components/ui/Spinner";
import DatePicker from "@/components/menu/DatePicker";
import MealPeriodTabs from "@/components/menu/MealPeriodTabs";
import MenuItemCard from "@/components/menu/MenuItemCard";
import AddToLogModal from "@/components/log/AddToLogModal";
import type {
  DiningHall,
  MenuItem,
  MealPeriod,
  NutritionSourceType,
} from "@/lib/types/nutrition";

export default function HallMenuPage() {
  const { hallId } = useParams<{ hallId: string }>();
  const [hall, setHall] = useState<DiningHall | null>(null);
  const [selectedDate, setSelectedDate] = useState(todayString());
  const [selectedMeal, setSelectedMeal] = useState<MealPeriod>("lunch");
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [availablePeriods, setAvailablePeriods] = useState<MealPeriod[]>([]);
  const [loading, setLoading] = useState(true);
  const [addItem, setAddItem] = useState<MenuItem | null>(null);

  const supabase = createClient();
  const router = useRouter();

  useEffect(() => {
    async function loadHall() {
      try {
        const { data } = await supabase
          .from("dining_halls")
          .select("*")
          .eq("id", hallId)
          .single();
        if (data) {
          setHall({
            id: data.id,
            name: data.name,
            college: data.college,
            provider: data.provider as DiningHall["provider"],
            providerCafeId: data.provider_cafe_id,
            sourceUrl: data.source_url,
          });
        }
      } catch (e) {
        console.error("Hall fetch error:", e);
      }
      setLoading(false);
    }
    loadHall();
  }, [hallId, supabase]);

  useEffect(() => {
    let cancelled = false;

    async function fetchMenu() {
      if (!hallId) return;
      try {
        const { data: instances } = await supabase
          .from("menu_instances")
          .select("id, meal_period, menu_item_id")
          .eq("dining_hall_id", hallId)
          .eq("date", selectedDate);

        if (cancelled) return;

        if (!instances || instances.length === 0) {
          setMenuItems([]);
          setAvailablePeriods([]);
          return;
        }

        const periods = [...new Set(instances.map((i) => i.meal_period))] as MealPeriod[];
        setAvailablePeriods(periods);
        if (!periods.includes(selectedMeal) && periods.length > 0) {
          setSelectedMeal(periods[0]);
        }

        const mealInstances = instances.filter((i) => i.meal_period === selectedMeal);
        const itemIds = mealInstances.map((i) => i.menu_item_id);

        if (itemIds.length === 0) {
          setMenuItems([]);
          return;
        }

        const { data: items } = await supabase
          .from("menu_items")
          .select("*, nutrition_facts(*)")
          .in("id", itemIds);

        if (!cancelled && items) {
          setMenuItems(
            items.map((i) => {
              const nf = Array.isArray(i.nutrition_facts)
                ? i.nutrition_facts[0]
                : i.nutrition_facts;
              return {
                id: i.id,
                diningHallId: i.dining_hall_id,
                name: i.name,
                description: i.description,
                station: i.station,
                dietaryFlags: i.dietary_flags ?? [],
                nutrition: nf
                  ? {
                      servingLabel: nf.serving_label,
                      calories: nf.calories != null ? Number(nf.calories) : null,
                      proteinG: nf.protein_g != null ? Number(nf.protein_g) : null,
                      carbsG: nf.carbs_g != null ? Number(nf.carbs_g) : null,
                      fatG: nf.fat_g != null ? Number(nf.fat_g) : null,
                      sourceType: nf.source_type as NutritionSourceType,
                    }
                  : null,
              };
            })
          );
        }
      } catch (e) {
        console.error("Menu fetch error:", e);
      }
    }

    fetchMenu();
    return () => { cancelled = true; };
  }, [hallId, selectedDate, selectedMeal, supabase]);

  async function handleAddToLog(data: {
    menuItemId: string;
    mealPeriod: MealPeriod;
    servingQty: number;
    itemName: string;
    servingLabel: string;
    calories: number | null;
    proteinG: number | null;
    carbsG: number | null;
    fatG: number | null;
    sourceType: NutritionSourceType;
  }) {
    try {
      let { data: log } = await supabase
        .from("meal_logs")
        .select("id")
        .eq("user_id", DEMO_USER_ID)
        .eq("date", selectedDate)
        .single();

      if (!log) {
        const { data: newLog } = await supabase
          .from("meal_logs")
          .insert({ user_id: DEMO_USER_ID, date: selectedDate })
          .select("id")
          .single();
        log = newLog;
      }
      if (!log) return;

      await supabase.from("meal_log_items").insert({
        meal_log_id: log.id,
        menu_item_id: data.menuItemId,
        meal_period: data.mealPeriod,
        item_name: data.itemName,
        serving_label: data.servingLabel,
        serving_qty: data.servingQty,
        calories: data.calories,
        protein_g: data.proteinG,
        carbs_g: data.carbsG,
        fat_g: data.fatG,
        source_type: data.sourceType,
      });

      setAddItem(null);
      router.push("/dashboard");
    } catch (e) {
      console.error("Add to log error:", e);
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (!hall) {
    return <p className="text-center text-text-muted py-12">Dining hall not found</p>;
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">{hall.name}</h1>
        <p className="text-sm text-text-muted">{hall.college}</p>
      </div>

      <DatePicker selectedDate={selectedDate} onSelect={setSelectedDate} />

      {availablePeriods.length > 0 && (
        <MealPeriodTabs
          periods={availablePeriods}
          selected={selectedMeal}
          onSelect={setSelectedMeal}
        />
      )}

      <Card className="p-4">
        {menuItems.length === 0 ? (
          <p className="text-sm text-text-muted text-center py-8">
            No menu items found for this date and meal.
          </p>
        ) : (
          menuItems.map((item) => (
            <MenuItemCard key={item.id} item={item} onAdd={setAddItem} />
          ))
        )}
      </Card>

      {addItem && (
        <AddToLogModal
          item={addItem}
          onClose={() => setAddItem(null)}
          onAdd={handleAddToLog}
        />
      )}
    </div>
  );
}
