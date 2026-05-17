"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { createClient } from "@/lib/supabase/client";
import { DEMO_USER_ID } from "@/lib/constants";
import { todayString } from "@/lib/utils/dates";
import Card from "@/components/ui/Card";
import { MenuItemSkeleton } from "@/components/ui/Skeleton";
import HallSelector from "@/components/menu/HallSelector";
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

const stagger = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.1 } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 16, filter: "blur(4px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { type: "spring" as const, stiffness: 200, damping: 25 } },
};

export default function MenuPage() {
  const [halls, setHalls] = useState<DiningHall[]>([]);
  const [selectedHall, setSelectedHall] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState(todayString());
  const [selectedMeal, setSelectedMeal] = useState<MealPeriod>("lunch");
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [availablePeriods, setAvailablePeriods] = useState<MealPeriod[]>([]);
  const [loading, setLoading] = useState(true);
  const [menuLoading, setMenuLoading] = useState(false);
  const [addItem, setAddItem] = useState<MenuItem | null>(null);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClient();
  const router = useRouter();

  useEffect(() => {
    async function loadHalls() {
      try {
        const { data } = await supabase.from("dining_halls").select("*").order("college");
        if (data) {
          const mapped: DiningHall[] = data.map((h) => ({
            id: h.id,
            name: h.name,
            college: h.college,
            provider: h.provider as DiningHall["provider"],
            providerCafeId: h.provider_cafe_id,
            sourceUrl: h.source_url,
          }));
          setHalls(mapped);
          if (mapped.length > 0 && !selectedHall) {
            setSelectedHall(mapped[0].id);
          }
        }
      } catch (e) {
        console.error("Menu halls fetch error:", e);
        setError("Could not connect to database. Check your Supabase configuration.");
      }
      setLoading(false);
    }
    loadHalls();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let cancelled = false;

    async function fetchMenu() {
      if (!selectedHall) return;
      setMenuLoading(true);

      try {
        const { data: instances } = await supabase
          .from("menu_instances")
          .select("id, meal_period, menu_item_id")
          .eq("dining_hall_id", selectedHall)
          .eq("date", selectedDate);

        if (cancelled) return;

        if (!instances || instances.length === 0) {
          setMenuItems([]);
          setAvailablePeriods([]);
          setMenuLoading(false);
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
          setMenuLoading(false);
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

      if (!cancelled) setMenuLoading(false);
    }

    fetchMenu();
    return () => { cancelled = true; };
  }, [selectedHall, selectedDate, selectedMeal, supabase]);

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
      <div className="space-y-4">
        <div className="h-7 w-36 animate-shimmer rounded-lg" />
        <div className="flex gap-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-14 w-24 animate-shimmer rounded-xl" />
          ))}
        </div>
        <Card className="p-4">
          {[1, 2, 3, 4].map((i) => (
            <MenuItemSkeleton key={i} />
          ))}
        </Card>
      </div>
    );
  }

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
      className="space-y-4"
      variants={stagger}
      initial="hidden"
      animate="show"
    >
      <motion.div variants={fadeUp}>
        <p className="text-xs text-text-light font-semibold uppercase tracking-widest mb-1">Dining Halls</p>
        <h1 className="text-2xl font-extrabold text-text tracking-tight">Browse Menu</h1>
      </motion.div>

      <motion.div variants={fadeUp}>
        <HallSelector halls={halls} selectedId={selectedHall} onSelect={setSelectedHall} />
      </motion.div>

      <motion.div variants={fadeUp}>
        <DatePicker selectedDate={selectedDate} onSelect={setSelectedDate} />
      </motion.div>

      {availablePeriods.length > 0 && (
        <motion.div variants={fadeUp}>
          <MealPeriodTabs
            periods={availablePeriods}
            selected={selectedMeal}
            onSelect={setSelectedMeal}
          />
        </motion.div>
      )}

      <motion.div variants={fadeUp}>
        <Card className="p-4">
          {menuLoading ? (
            <div>
              {[1, 2, 3, 4, 5].map((i) => (
                <MenuItemSkeleton key={i} />
              ))}
            </div>
          ) : menuItems.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-14"
            >
              <motion.div
                className="text-4xl mb-3"
                animate={{ y: [0, -4, 0] }}
                transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
              >
                🍽️
              </motion.div>
              <p className="text-sm font-semibold text-text mb-1">No menu items yet</p>
              <p className="text-xs text-text-muted max-w-[240px] mx-auto leading-relaxed">
                Menu data updates daily. Try selecting a different date or dining hall.
              </p>
            </motion.div>
          ) : (
            menuItems.map((item, i) => (
              <MenuItemCard
                key={item.id}
                item={item}
                onAdd={setAddItem}
                index={i}
              />
            ))
          )}
        </Card>
      </motion.div>

      {addItem && (
        <AddToLogModal
          item={addItem}
          onClose={() => setAddItem(null)}
          onAdd={handleAddToLog}
        />
      )}
    </motion.div>
  );
}
