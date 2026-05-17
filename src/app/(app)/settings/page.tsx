"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { createClient } from "@/lib/supabase/client";
import { DEMO_USER_ID } from "@/lib/constants";
import Card from "@/components/ui/Card";
import { CardSkeleton } from "@/components/ui/Skeleton";
import type { DiningHall } from "@/lib/types/nutrition";

const stagger = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.12 } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 16, filter: "blur(4px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { type: "spring" as const, stiffness: 200, damping: 25 } },
};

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
      <div className="space-y-4">
        <div className="h-7 w-24 animate-shimmer rounded-lg" />
        <CardSkeleton />
        <CardSkeleton />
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

  const inputClass =
    "w-full px-4 py-3 rounded-xl border border-black/[0.06] bg-white/50 text-sm text-text font-medium " +
    "placeholder:text-text-light focus:outline-none focus:ring-2 focus:ring-primary/15 " +
    "focus:border-primary/30 focus:bg-white transition-all";

  return (
    <motion.div
      className="space-y-5"
      variants={stagger}
      initial="hidden"
      animate="show"
    >
      <motion.div variants={fadeUp}>
        <p className="text-xs text-text-light font-semibold uppercase tracking-widest mb-1">Configuration</p>
        <h1 className="text-2xl font-extrabold text-text tracking-tight">Settings</h1>
      </motion.div>

      <form onSubmit={handleSave} className="space-y-5">
        <motion.div variants={fadeUp}>
          <Card className="p-5">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center text-sm">
                🎯
              </div>
              <h2 className="font-semibold text-base text-text">Daily Goals</h2>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-text-muted mb-1.5 uppercase tracking-wide">
                  Calories
                </label>
                <input
                  type="number"
                  value={calorieTarget}
                  onChange={(e) => setCalorieTarget(e.target.value)}
                  className={inputClass}
                  placeholder="2000"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-muted mb-1.5 uppercase tracking-wide">
                  Protein (g)
                </label>
                <input
                  type="number"
                  value={proteinTarget}
                  onChange={(e) => setProteinTarget(e.target.value)}
                  className={inputClass}
                  placeholder="150"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-muted mb-1.5 uppercase tracking-wide">
                  Carbs (g)
                </label>
                <input
                  type="number"
                  value={carbsTarget}
                  onChange={(e) => setCarbsTarget(e.target.value)}
                  className={inputClass}
                  placeholder="250"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-muted mb-1.5 uppercase tracking-wide">
                  Fat (g)
                </label>
                <input
                  type="number"
                  value={fatTarget}
                  onChange={(e) => setFatTarget(e.target.value)}
                  className={inputClass}
                  placeholder="65"
                />
              </div>
            </div>
          </Card>
        </motion.div>

        <motion.div variants={fadeUp}>
          <Card className="p-5">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent/10 to-accent/5 flex items-center justify-center text-sm">
                🏫
              </div>
              <h2 className="font-semibold text-base text-text">Preferences</h2>
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1.5 uppercase tracking-wide">
                Default Dining Hall
              </label>
              <select
                value={defaultHall}
                onChange={(e) => setDefaultHall(e.target.value)}
                className={inputClass}
              >
                <option value="">Select a hall</option>
                {halls.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name} ({h.college})
                  </option>
                ))}
              </select>
            </div>
          </Card>
        </motion.div>

        <motion.div variants={fadeUp}>
          <motion.button
            type="submit"
            disabled={saving}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.97 }}
            className={`w-full py-3.5 rounded-xl font-bold text-sm transition-all ${
              saved
                ? "bg-gradient-to-r from-accent to-accent-light text-white shadow-md shadow-accent/20"
                : "bg-gradient-to-r from-primary to-primary-light text-white hover:shadow-lg hover:shadow-primary/25"
            } disabled:opacity-50`}
          >
            <AnimatePresence mode="wait">
              {saving ? (
                <motion.span key="saving" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  Saving...
                </motion.span>
              ) : saved ? (
                <motion.span key="saved" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
                  ✓ Saved!
                </motion.span>
              ) : (
                <motion.span key="save" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  Save goals
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </motion.div>
      </form>
    </motion.div>
  );
}
