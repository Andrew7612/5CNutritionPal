import type { DiningHallConfig, ParsedMenuItem } from "../types";
import type { MealPeriod } from "@/lib/types/nutrition";
import { fetchWithRetry } from "../utils/http";
import { cleanItemName, parseNumber } from "../utils/normalize";

/**
 * Sodexo parser for HMC Hoch-Shanahan Dining Commons.
 *
 * Extracts menu data from the `window.__PRELOADED_STATE__` JSON
 * embedded in the Sodexo SPA shell. The preloaded state contains
 * a `composition.subject.regions` array where the Menu fragment
 * holds sections (meal periods) → groups (stations) → items with
 * full nutrition information.
 */

const SODEXO_MEAL_MAP: Record<string, MealPeriod> = {
  breakfast: "breakfast",
  brunch: "brunch",
  lunch: "lunch",
  dinner: "dinner",
};

interface SodexoItem {
  course?: string;
  meal?: string;
  menuItemId?: number;
  formalName?: string;
  description?: string | null;
  calories?: number | string | null;
  fat?: number | string | null;
  protein?: number | string | null;
  carbohydrates?: number | string | null;
  dietaryFiber?: number | string | null;
  sodium?: number | string | null;
  portionSize?: string | null;
  portion?: string | null;
  isVegan?: boolean;
  isVegetarian?: boolean;
  isPlantBased?: boolean;
}

interface SodexoSection {
  name: string;
  groups: { name: string; items: SodexoItem[] }[];
}

function extractPreloadedState(html: string): SodexoSection[] | null {
  const match = html.match(/window\.__PRELOADED_STATE__\s*=\s*(\{.+)/);
  if (!match) return null;

  const raw = match[1];
  let depth = 0;
  let end = 0;
  for (let i = 0; i < raw.length; i++) {
    if (raw[i] === "{") depth++;
    else if (raw[i] === "}") depth--;
    if (depth === 0) {
      end = i + 1;
      break;
    }
  }
  if (end === 0) return null;

  try {
    const data = JSON.parse(raw.slice(0, end));
    const regions = data?.composition?.subject?.regions;
    if (!Array.isArray(regions)) return null;

    for (const region of regions) {
      const fragments = region?.fragments;
      if (!Array.isArray(fragments)) continue;
      for (const frag of fragments) {
        if (frag?.type === "Menu" || frag?.content?.main?.sections) {
          const sections = frag.content?.main?.sections;
          if (Array.isArray(sections) && sections.length > 0) {
            return sections;
          }
        }
      }
    }
  } catch (err) {
    console.error("[sodexo] Failed to parse __PRELOADED_STATE__:", err);
  }
  return null;
}

export async function parseSodexo(
  config: DiningHallConfig,
  date: Date
): Promise<ParsedMenuItem[]> {
  const items: ParsedMenuItem[] = [];

  try {
    const url = config.sourceUrl;
    console.log(`[sodexo] Fetching ${url}`);
    const response = await fetchWithRetry(url);
    if (!response.ok) {
      console.error(`[sodexo] Failed to fetch ${url}: ${response.status}`);
      return [];
    }

    const html = await response.text();
    const sections = extractPreloadedState(html);

    if (!sections || sections.length === 0) {
      console.warn(
        `[sodexo] No preloaded menu data found for ${config.name}. ` +
        `The site may have changed its data embedding approach.`
      );
      return [];
    }

    console.log(`[sodexo] ${config.name}: found ${sections.length} meal sections`);

    for (const section of sections) {
      const mealLabel = (section.name || "").toLowerCase().trim();
      const mealPeriod = SODEXO_MEAL_MAP[mealLabel] ?? "lunch";

      for (const group of section.groups || []) {
        const station = (group.name || "").toLowerCase().trim() || null;

        for (const item of group.items || []) {
          const name = cleanItemName(item.formalName || "");
          if (!name || name.length < 2) continue;

          const calories = parseNumber(item.calories);
          const proteinG = parseNumber(item.protein);
          const carbsG = parseNumber(item.carbohydrates);
          const fatG = parseNumber(item.fat);
          const fiberG = parseNumber(item.dietaryFiber);
          const sodiumMg = parseNumber(item.sodium);

          const servingLabel = item.portionSize
            ? `${item.portionSize}${item.portion ? " " + item.portion : ""}`
            : "1 serving";

          const flags: string[] = [];
          if (item.isVegan) flags.push("vegan");
          if (item.isVegetarian) flags.push("vegetarian");
          if (item.isPlantBased) flags.push("plant_based");

          const hasNutrition = calories != null || proteinG != null;

          items.push({
            name,
            station,
            mealPeriod,
            description: item.description || null,
            dietaryFlags: flags,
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
            externalId: item.menuItemId ? String(item.menuItemId) : null,
          });
        }
      }
    }

    console.log(`[sodexo] ${config.name}: parsed ${items.length} total items`);
  } catch (err) {
    console.error(`[sodexo] Error parsing ${config.name}:`, err);
  }

  return items;
}
