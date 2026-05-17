import type { DiningHallConfig, ParsedMenuItem } from "../types";
import type { MealPeriod } from "@/lib/types/nutrition";
import { fetchWithRetry, formatDateParam } from "../utils/http";
import { cleanItemName, parseNumber } from "../utils/normalize";

/**
 * Bon Appétit parser for CMC Collins, Pitzer McConnell, Scripps Malott.
 *
 * Extracts menu data from the embedded `Bamco.menu_items` and
 * `Bamco.dayparts` JSON objects that Bon Appétit sites render
 * inline in the HTML. These contain full item metadata including
 * nutrition details, dietary icons, station assignments, and
 * meal period (daypart) mappings.
 */

const MEAL_PERIOD_MAP: Record<string, MealPeriod> = {
  breakfast: "breakfast",
  brunch: "brunch",
  lunch: "lunch",
  dinner: "dinner",
  "late night": "late_night",
  "continental breakfast": "breakfast",
};

function guessMealPeriod(label: string): MealPeriod {
  const lower = label.toLowerCase().trim();
  for (const [key, val] of Object.entries(MEAL_PERIOD_MAP)) {
    if (lower.includes(key)) return val;
  }
  return "lunch";
}

interface BamcoNutritionDetails {
  calories?: { value: string };
  servingSize?: { value: string; unit: string };
  fatContent?: { value: string };
  proteinContent?: { value: string };
  carbohydrateContent?: { value: string };
  fiberContent?: { value: string };
  sodiumContent?: { value: string };
}

interface BamcoItem {
  id: string;
  label: string;
  description?: string;
  station?: string;
  station_id?: string;
  cor_icon?: Record<string, string>;
  nutrition?: { kcal?: string };
  nutrition_details?: BamcoNutritionDetails;
  nutrition_link?: string;
}

interface BamcoStation {
  id: string;
  label: string;
  items: string[];
}

interface BamcoDaypart {
  id: string;
  label: string;
  starttime: string;
  endtime: string;
  stations: BamcoStation[];
}

function extractBamcoJson(html: string): {
  items: Record<string, BamcoItem>;
  dayparts: Record<string, BamcoDaypart>;
} | null {
  const items: Record<string, BamcoItem> = {};
  const dayparts: Record<string, BamcoDaypart> = {};

  const itemsMatch = html.match(/Bamco\.menu_items\s*=\s*(\{.+?\});\s*\n/);
  if (!itemsMatch) return null;

  try {
    Object.assign(items, JSON.parse(itemsMatch[1]));
  } catch {
    return null;
  }

  const daypartRegex = /Bamco\.dayparts\['(\d+)'\]\s*=\s*(\{.+?\});\s*\n/g;
  let dpMatch;
  while ((dpMatch = daypartRegex.exec(html)) !== null) {
    try {
      dayparts[dpMatch[1]] = JSON.parse(dpMatch[2]);
    } catch {
      continue;
    }
  }

  if (Object.keys(items).length === 0) return null;
  return { items, dayparts };
}

function parseNutritionValue(val: string | undefined): number | null {
  if (!val) return null;
  const cleaned = val.replace(/[<>]/g, "").trim();
  return parseNumber(cleaned);
}

function extractDietaryFlags(corIcon: Record<string, string> | undefined): string[] {
  if (!corIcon) return [];
  const flags: string[] = [];
  for (const label of Object.values(corIcon)) {
    const lower = label.toLowerCase();
    if (lower.includes("vegan")) flags.push("vegan");
    else if (lower.includes("vegetarian")) flags.push("vegetarian");
    if (lower.includes("gluten")) flags.push("gluten_free");
  }
  return flags;
}

function cleanStationName(raw: string | undefined): string | null {
  if (!raw) return null;
  return raw
    .replace(/<[^>]*>/g, "")
    .replace(/^@/, "")
    .trim()
    .toLowerCase() || null;
}

export async function parseBonAppetit(
  config: DiningHallConfig,
  date: Date
): Promise<ParsedMenuItem[]> {
  const dateStr = formatDateParam(date);
  const items: ParsedMenuItem[] = [];

  try {
    const url = `${config.sourceUrl.replace(/\/$/, "")}/${dateStr}/`;
    console.log(`[bon-appetit] Fetching ${url}`);
    const response = await fetchWithRetry(url);
    if (!response.ok) {
      console.error(`[bon-appetit] Failed to fetch ${url}: ${response.status}`);
      return [];
    }

    const html = await response.text();
    const bamco = extractBamcoJson(html);

    if (!bamco) {
      console.warn(
        `[bon-appetit] No embedded Bamco JSON found for ${config.name}. ` +
        `The site may use a newer template that loads menus via AJAX.`
      );
      return [];
    }

    console.log(
      `[bon-appetit] ${config.name}: found ${Object.keys(bamco.items).length} items, ` +
      `${Object.keys(bamco.dayparts).length} dayparts`
    );

    const itemDaypartMap = new Map<string, { mealPeriod: MealPeriod; stationLabel: string }>();
    for (const dp of Object.values(bamco.dayparts)) {
      const mealPeriod = guessMealPeriod(dp.label);
      for (const station of dp.stations) {
        for (const itemId of station.items) {
          if (!itemDaypartMap.has(itemId)) {
            itemDaypartMap.set(itemId, { mealPeriod, stationLabel: station.label });
          }
        }
      }
    }

    for (const [itemId, item] of Object.entries(bamco.items)) {
      const name = cleanItemName(item.label);
      if (!name || name.length < 2) continue;

      const mapping = itemDaypartMap.get(itemId);
      const mealPeriod = mapping?.mealPeriod ?? "lunch";
      const stationFromDaypart = mapping?.stationLabel ?? null;
      const station = cleanStationName(item.station) ?? stationFromDaypart;

      const nd = item.nutrition_details;
      const hasDetails = nd && Object.keys(nd).length > 0;

      const calories = hasDetails
        ? parseNutritionValue(nd?.calories?.value)
        : parseNumber(item.nutrition?.kcal);
      const proteinG = hasDetails ? parseNutritionValue(nd?.proteinContent?.value) : null;
      const carbsG = hasDetails ? parseNutritionValue(nd?.carbohydrateContent?.value) : null;
      const fatG = hasDetails ? parseNutritionValue(nd?.fatContent?.value) : null;
      const fiberG = hasDetails ? parseNutritionValue(nd?.fiberContent?.value) : null;
      const sodiumMg = hasDetails ? parseNutritionValue(nd?.sodiumContent?.value) : null;

      const servingSize = nd?.servingSize;
      const servingLabel = servingSize
        ? `${servingSize.value} ${servingSize.unit}`.trim()
        : "1 serving";

      const hasNutrition = calories != null || proteinG != null;

      items.push({
        name,
        station,
        mealPeriod,
        description: item.description || null,
        dietaryFlags: extractDietaryFlags(item.cor_icon),
        nutrition: {
          servingLabel,
          calories,
          proteinG,
          carbsG,
          fatG,
          fiberG,
          sodiumMg,
          sourceType: hasNutrition ? "official" : "unavailable",
        },
        externalId: itemId,
      });
    }
  } catch (err) {
    console.error(`[bon-appetit] Error parsing ${config.name}:`, err);
  }

  return items;
}
