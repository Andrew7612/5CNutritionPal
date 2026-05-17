/**
 * Import menu data from xlsx spreadsheets in data/menus/ into Supabase.
 *
 * Filenames follow the pattern: {hall}_{day}_{meal}.xlsx
 * e.g. frary_friday_lunch.xlsx
 *
 * Maps day-of-week names to actual dates for the current week,
 * then upserts menu_items, nutrition_facts, and menu_instances.
 *
 * Usage: node scripts/import-spreadsheets.mjs
 */

import { readFileSync, readdirSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { createClient } from "@supabase/supabase-js";
import XLSX from "xlsx";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");

// Load env
const envPath = join(ROOT, ".env.local");
const envText = readFileSync(envPath, "utf-8");
const env = {};
for (const line of envText.split("\n")) {
  const idx = line.indexOf("=");
  if (idx > 0) {
    env[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
  }
}

const SUPABASE_URL = env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = env.SUPABASE_SERVICE_ROLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error("Missing Supabase credentials in .env.local");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const DAY_INDEX = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

const MEAL_MAP = {
  breakfast: "breakfast",
  lunch: "lunch",
  dinner: "dinner",
};

function getDatesForWeek(weeksAhead = 0) {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const monday = new Date(now);
  monday.setDate(now.getDate() - dayOfWeek + 1 + weeksAhead * 7);

  const dates = {};
  for (const [name, idx] of Object.entries(DAY_INDEX)) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + (idx === 0 ? 6 : idx - 1));
    dates[name] = d.toLocaleDateString("en-CA");
  }
  return dates;
}

function parseFilename(filename) {
  const base = filename.replace(".xlsx", "");
  const parts = base.split("_");
  if (parts.length < 3) return null;
  const hall = parts[0];
  const day = parts[1];
  const meal = parts[2];
  if (!DAY_INDEX.hasOwnProperty(day)) return null;
  if (!MEAL_MAP[meal]) return null;
  return { hall, day, meal: MEAL_MAP[meal] };
}

async function getOrCreateHall(hallSlug) {
  const hallNames = {
    frary: { name: "Frary", college: "Pomona" },
    frank: { name: "Frank", college: "Pomona" },
    oldenborg: { name: "Oldenborg", college: "Pomona" },
    collins: { name: "Collins", college: "CMC" },
    mcconnell: { name: "McConnell", college: "Pitzer" },
    malott: { name: "Malott", college: "Scripps" },
    hoch: { name: "Hoch-Shanahan", college: "Harvey Mudd" },
  };

  const info = hallNames[hallSlug] || { name: hallSlug, college: "Unknown" };

  const { data: existing } = await supabase
    .from("dining_halls")
    .select("id")
    .eq("name", info.name)
    .single();

  if (existing) return existing.id;

  const { data: created, error } = await supabase
    .from("dining_halls")
    .upsert(
      {
        name: info.name,
        college: info.college,
        provider: "spreadsheet",
        source_url: "",
      },
      { onConflict: "name,college" }
    )
    .select("id")
    .single();

  if (error) {
    console.error(`Failed to create hall ${info.name}:`, error.message);
    return null;
  }
  return created.id;
}

async function importFile(filePath, hallId, mealPeriod, date) {
  const wb = XLSX.readFile(filePath);
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(ws);

  let upserted = 0;
  let errors = 0;

  for (const row of rows) {
    const name = (row["Item"] || "").toString().trim();
    if (!name || name === "AVERAGE") continue;

    const calories = row["Calories (kcal)"] ?? null;
    const proteinG = row["Protein (g)"] ?? null;
    const carbsG = row["Carbs (g)"] ?? null;
    const fatG = row["Fats - Sat+Trans (g)"] ?? null;
    const fiberG = row["Fiber (g)"] ?? null;
    const sodiumMg = row["Sodium (mg)"] ?? null;
    const servingLabel = (row["Serving Size"] || "1 serving").toString();

    try {
      const { data: menuItem, error: itemError } = await supabase
        .from("menu_items")
        .upsert(
          {
            dining_hall_id: hallId,
            name,
            station: null,
            description: null,
            dietary_flags: [],
            updated_at: new Date().toISOString(),
          },
          { onConflict: "dining_hall_id,name,station" }
        )
        .select("id")
        .single();

      if (itemError || !menuItem) {
        console.error(`  Failed to upsert item "${name}":`, itemError?.message);
        errors++;
        continue;
      }

      await supabase.from("nutrition_facts").upsert(
        {
          menu_item_id: menuItem.id,
          serving_label: servingLabel,
          calories: calories != null ? Math.round(calories * 100) / 100 : null,
          protein_g: proteinG != null ? Math.round(proteinG * 100) / 100 : null,
          carbs_g: carbsG != null ? Math.round(carbsG * 100) / 100 : null,
          fat_g: fatG != null ? Math.round(fatG * 100) / 100 : null,
          fiber_g: fiberG != null ? Math.round(fiberG * 100) / 100 : null,
          sodium_mg: sodiumMg != null ? Math.round(sodiumMg * 100) / 100 : null,
          source_type: "official",
          last_updated_at: new Date().toISOString(),
        },
        { onConflict: "menu_item_id" }
      );

      await supabase.from("menu_instances").upsert(
        {
          menu_item_id: menuItem.id,
          dining_hall_id: hallId,
          date,
          meal_period: mealPeriod,
        },
        { onConflict: "menu_item_id,dining_hall_id,date,meal_period" }
      );

      upserted++;
    } catch (err) {
      console.error(`  Error processing "${name}":`, err.message);
      errors++;
    }
  }

  return { upserted, errors, total: rows.filter((r) => r.Item && r.Item !== "AVERAGE").length };
}

async function main() {
  const menusDir = join(ROOT, "data", "menus");
  const files = readdirSync(menusDir).filter((f) => f.endsWith(".xlsx"));

  if (files.length === 0) {
    console.log("No .xlsx files found in data/menus/");
    return;
  }

  console.log(`Found ${files.length} spreadsheet files\n`);

  // Generate dates for current week and next week
  const thisWeekDates = getDatesForWeek(0);
  const nextWeekDates = getDatesForWeek(1);

  console.log("This week dates:", thisWeekDates);
  console.log("Next week dates:", nextWeekDates);
  console.log();

  const hallCache = {};
  let totalUpserted = 0;
  let totalErrors = 0;

  for (const file of files.sort()) {
    const parsed = parseFilename(file);
    if (!parsed) {
      console.log(`Skipping ${file} (unrecognized filename format)`);
      continue;
    }

    if (!hallCache[parsed.hall]) {
      hallCache[parsed.hall] = await getOrCreateHall(parsed.hall);
    }
    const hallId = hallCache[parsed.hall];
    if (!hallId) {
      console.log(`Skipping ${file} (no hall ID)`);
      continue;
    }

    const thisDate = thisWeekDates[parsed.day];
    const nextDate = nextWeekDates[parsed.day];
    const filePath = join(menusDir, file);

    // Import for this week
    const r1 = await importFile(filePath, hallId, parsed.meal, thisDate);
    // Import for next week (recurring menu)
    const r2 = await importFile(filePath, hallId, parsed.meal, nextDate);

    const total = r1.upserted + r2.upserted;
    const errs = r1.errors + r2.errors;
    totalUpserted += total;
    totalErrors += errs;

    console.log(
      `✓ ${file} → ${parsed.day} (${thisDate}, ${nextDate}) ${parsed.meal}: ${r1.total} items, ${total} upserted, ${errs} errors`
    );
  }

  console.log(
    `\nDone! ${totalUpserted} total upserts, ${totalErrors} errors across ${files.length} files`
  );
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
