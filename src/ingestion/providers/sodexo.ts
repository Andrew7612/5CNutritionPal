import * as cheerio from "cheerio";
import type { DiningHallConfig, ParsedMenuItem } from "../types";
import type { MealPeriod } from "@/lib/types/nutrition";
import { fetchWithRetry, formatDateParam } from "../utils/http";
import { cleanItemName, parseNumber } from "../utils/normalize";

/**
 * Sodexo parser for HMC Hoch-Shanahan Dining Commons.
 *
 * Strategy:
 * 1. Fetch the Sodexo page which renders menus client-side
 * 2. Look for embedded JSON data in script tags (Sodexo often embeds
 *    menu data as JSON for client-side hydration)
 * 3. Fallback to HTML parsing if embedded JSON is not found
 *
 * Sodexo provides full nutrition labels including calories, fat, protein,
 * carbs, fiber, and sodium per item.
 *
 * NOTE: Sodexo sites use a React SPA. The data may be loaded via:
 * - Embedded JSON in a <script> tag (window.__INITIAL_STATE__ or similar)
 * - XHR to an internal API (e.g., /api/menu/items?date=...)
 * If the initial HTML doesn't contain menu data, you'll need to find
 * the XHR endpoint by inspecting network requests in the browser.
 */

const SODEXO_MEAL_MAP: Record<string, MealPeriod> = {
  breakfast: "breakfast",
  brunch: "brunch",
  lunch: "lunch",
  dinner: "dinner",
};

interface SodexoMenuItem {
  name?: string;
  title?: string;
  menuItemName?: string;
  calories?: string | number;
  fat?: string | number;
  totalFat?: string | number;
  protein?: string | number;
  carbohydrates?: string | number;
  totalCarbohydrates?: string | number;
  fiber?: string | number;
  dietaryFiber?: string | number;
  sodium?: string | number;
  servingSize?: string;
  course?: string;
  mealName?: string;
  allergens?: string[];
  isVegan?: boolean;
  isVegetarian?: boolean;
}

function extractEmbeddedJson(html: string): SodexoMenuItem[] | null {
  // Sodexo sites often embed menu data in script tags
  const patterns = [
    /window\.__INITIAL_STATE__\s*=\s*({[\s\S]*?});/,
    /window\.__DATA__\s*=\s*({[\s\S]*?});/,
    /"menuItems"\s*:\s*(\[[\s\S]*?\])/,
    /"items"\s*:\s*(\[[\s\S]*?\])/,
  ];

  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match) {
      try {
        const data = JSON.parse(match[1]);
        if (Array.isArray(data)) return data;
        if (data.menuItems) return data.menuItems;
        if (data.items) return data.items;
      } catch {
        continue;
      }
    }
  }

  return null;
}

export async function parseSodexo(
  config: DiningHallConfig,
  date: Date
): Promise<ParsedMenuItem[]> {
  const dateStr = formatDateParam(date);
  const items: ParsedMenuItem[] = [];

  try {
    const url = config.sourceUrl;
    const response = await fetchWithRetry(url);
    if (!response.ok) {
      console.error(`[sodexo] Failed to fetch ${url}: ${response.status}`);
      return [];
    }

    const html = await response.text();

    // Try embedded JSON first
    const jsonItems = extractEmbeddedJson(html);
    if (jsonItems && jsonItems.length > 0) {
      for (const item of jsonItems) {
        const name = cleanItemName(
          (item.name || item.title || item.menuItemName || "").toString()
        );
        if (!name || name.length < 2) continue;

        const calories = parseNumber(item.calories);
        const proteinG = parseNumber(item.protein);
        const carbsG = parseNumber(item.carbohydrates ?? item.totalCarbohydrates);
        const fatG = parseNumber(item.fat ?? item.totalFat);
        const fiberG = parseNumber(item.fiber ?? item.dietaryFiber);
        const sodiumMg = parseNumber(item.sodium);

        const mealName = (item.mealName || item.course || "lunch").toString().toLowerCase();
        const mealPeriod = SODEXO_MEAL_MAP[mealName] ?? "lunch";

        const flags: string[] = [];
        if (item.isVegan) flags.push("vegan");
        if (item.isVegetarian) flags.push("vegetarian");

        const hasNutrition = calories != null || proteinG != null;

        items.push({
          name,
          station: (item.course || "").toString().toLowerCase() || null,
          mealPeriod,
          description: null,
          dietaryFlags: flags,
          nutrition: {
            servingLabel: item.servingSize || "1 serving",
            calories,
            proteinG,
            carbsG,
            fatG,
            fiberG,
            sodiumMg,
            sourceType: hasNutrition ? "official" : "unavailable",
          },
          externalId: null,
        });
      }
      return items;
    }

    // Fallback: parse HTML structure
    const $ = cheerio.load(html);

    // Sodexo sites typically organize by meal period tabs
    $(".accordionBody, .meal-period, [data-meal-name], .menu-category").each((_i, section) => {
      const $section = $(section);
      const mealLabel =
        $section.attr("data-meal-name") ||
        $section.prev("h2, h3, .accordionHeader").text() ||
        "";
      const mealPeriod = SODEXO_MEAL_MAP[mealLabel.toLowerCase().trim()] ?? "lunch";

      $section.find(".menu-item, .menuItem, li, tr").each((_j, itemEl) => {
        const $item = $(itemEl);
        const name = cleanItemName(
          $item.find(".menu-item-name, .item-name, td:first-child").text()
        );
        if (!name || name.length < 2) return;

        // Sodexo often shows calories in a specific element
        const calText =
          $item.find(".menu-item-calories, .calories, td.calories").text();
        const calMatch = calText.match(/(\d+)/);
        const calories = calMatch ? parseNumber(calMatch[1]) : null;

        // Check for diet icons
        const flags: string[] = [];
        const itemHtml = $item.html() || "";
        if (itemHtml.includes("vegan") || itemHtml.includes("Vegan")) flags.push("vegan");
        if (itemHtml.includes("vegetarian") || itemHtml.includes("Vegetarian")) flags.push("vegetarian");

        items.push({
          name,
          station: null,
          mealPeriod,
          description: null,
          dietaryFlags: flags,
          nutrition: {
            servingLabel: "1 serving",
            calories,
            proteinG: null,
            carbsG: null,
            fatG: null,
            fiberG: null,
            sodiumMg: null,
            sourceType: calories != null ? "official" : "unavailable",
          },
          externalId: null,
        });
      });
    });

    // Additional fallback: look for nutrition calculator data
    // The Sodexo nutrition calculator provides detailed macros per item
    // but requires interaction. We capture what we can from static HTML.
    if (items.length === 0) {
      console.warn(
        `[sodexo] No items found via HTML parsing for ${config.name} on ${dateStr}. ` +
          `This likely means the site loads data via JavaScript. ` +
          `Consider using a headless browser or finding the XHR endpoint.`
      );
    }
  } catch (err) {
    console.error(`[sodexo] Error parsing ${config.name}:`, err);
  }

  return items;
}
