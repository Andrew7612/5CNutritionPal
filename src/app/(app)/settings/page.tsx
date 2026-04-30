"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { DEMO_USER_ID } from "@/lib/constants";
import Card from "@/components/ui/Card";
import Spinner from "@/components/ui/Spinner";
import type { DiningHall } from "@/lib/types/nutrition";

export default function SettingsPage() {
  const [calorieTarget, setCalorieTarget] = useState("");
  const [proteinTarget, setProteinTarget] = useState("");
  const [carbsTarget, setCarbsTarget] = useState("");
  const [fatTarget, setFatTarget] = useState("");
  const [defaultHall, setDefaultHall] = useState("");
  const [halls, setHalls] = useState<DiningHall[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();

  useEffect(() => {
    async function load() {
      try {
        const [hallsRes, goalsRes] = await Promise.all([
          supabase.from("dining_halls").select("*").order("college"),
          supabase
            .from("user_goals")
            .select("*")
            .eq("user_id", DEMO_USER_ID)
            .order("effective_from", { ascending: false })
            .limit(1)
            .single(),
        ]);

        if (hallsRes.data) {
          setHalls(
            hallsRes.data.map((h) => ({
              id: h.id,
              name: h.name,
              college: h.college,
              provider: h.provider as DiningHall["provider"],
              providerCafeId: h.provider_cafe_id,
              sourceUrl: h.source_url,
            }))
          );
        }

        if (goalsRes.data) {
          setCalorieTarget(goalsRes.data.calorie_target?.toString() ?? "");
          setProteinTarget(goalsRes.data.protein_g_target?.toString() ?? "");
          setCarbsTarget(goalsRes.data.carbs_g_target?.toString() ?? "");
          setFatTarget(goalsRes.data.fat_g_target?.toString() ?? "");
        }
      } catch (e) {
        console.error("Settings fetch error:", e);
        setError("Could not connect to database. Check your Supabase configuration.");
      }
      setLoading(false);
    }
    load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    try {
      const today = new Date().toLocaleDateString("en-CA");

      await supabase.from("user_goals").upsert(
        {
          user_id: DEMO_USER_ID,
          calorie_target: calorieTarget ? Number(calorieTarget) : null,
          protein_g_target: proteinTarget ? Number(proteinTarget) : null,
          carbs_g_target: carbsTarget ? Number(carbsTarget) : null,
          fat_g_target: fatTarget ? Number(fatTarget) : null,
          effective_from: today,
        },
        { onConflict: "user_id,effective_from" }
      );

      if (defaultHall) {
        await supabase
          .from("profiles")
          .update({ default_dining_hall_id: defaultHall })
          .eq("id", DEMO_USER_ID);
      }

      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e) {
      console.error("Settings save error:", e);
    }
    setSaving(false);
  }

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
      <h1 className="text-xl font-bold">Settings</h1>

      <Card className="p-5">
        <form onSubmit={handleSave} className="space-y-4">
          <h2 className="font-semibold">Daily Goals</h2>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">Calories (kcal)</label>
              <input
                type="number"
                value={calorieTarget}
                onChange={(e) => setCalorieTarget(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                placeholder="2000"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Protein (g)</label>
              <input
                type="number"
                value={proteinTarget}
                onChange={(e) => setProteinTarget(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                placeholder="150"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Carbs (g)</label>
              <input
                type="number"
                value={carbsTarget}
                onChange={(e) => setCarbsTarget(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                placeholder="250"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Fat (g)</label>
              <input
                type="number"
                value={fatTarget}
                onChange={(e) => setFatTarget(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                placeholder="65"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Default Dining Hall</label>
            <select
              value={defaultHall}
              onChange={(e) => setDefaultHall(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-border bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
            >
              <option value="">Select a hall</option>
              {halls.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name} ({h.college})
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-primary text-white py-2.5 rounded-lg font-medium hover:bg-primary-dark transition-colors disabled:opacity-50"
          >
            {saving ? "Saving..." : saved ? "Saved!" : "Save goals"}
          </button>
        </form>
      </Card>
    </div>
  );
}
