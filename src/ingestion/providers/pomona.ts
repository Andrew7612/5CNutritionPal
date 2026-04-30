import * as cheerio from "cheerio";
import type { DiningHallConfig, ParsedMenuItem } from "../types";
import type { MealPeriod } from "@/lib/types/nutrition";
import { fetchWithRetry, formatDateParam } from "../utils/http";
import { cleanItemName } from "../utils/normalize";

/**
 * Pomona parser for Frank, Frary, and Oldenborg dining halls.
 *
 * Strategy:
 * 1. Fetch the Pomona dining menu page for the given hall
 * 2. Parse menu items from the HTML structure
 * 3. Pomona dining is self-operated and may use an embedded menu widget
 *    (possibly from a third-party like CampusDish or Nutrislice)
 *
 * Nutrition data availability is limited for Pomona. Most items will be
 * marked as 'unavailable' initially. If Pomona publishes nutrition info
 * in the future, update this parser accordingly.
 *
 * NOTE: The Pomona menu pages load content dynamically. If the HTML
 * doesn't contain menu data, the site likely uses:
 * - An iframe embedding another service
 * - Client-side JS that fetches from an API
 * In either case, you'll need to inspect the page source to find the
 * actual data source.
 */

const POMONA_MEAL_MAP: Record<string, MealPeriod> = {
  breakfast: "breakfast",
  "continental breakfast": "breakfast",
  brunch: "brunch",
  lunch: "lunch",
  "continuous service": "lunch",
  dinner: "dinner",
};

function guessMealPeriod(text: string): MealPeriod {
  const lower = text.toLowerCase().trim();
  for (const [key, val] of Object.entries(POMONA_MEAL_MAP)) {
    if (lower.includes(key)) return val;
  }
  return "lunch";
}

export async function parsePomona(
  config: DiningHallConfig,
  date: Date
): Promise<ParsedMenuItem[]> {
  const dateStr = formatDateParam(date);
  const items: ParsedMenuItem[] = [];

  try {
    const response = await fetchWithRetry(config.sourceUrl);
    if (!response.ok) {
      console.error(`[pomona] Failed to fetch ${config.sourceUrl}: ${response.status}`);
      return [];
    }

    const html = await response.text();
    const $ = cheerio.load(html);

    // Look for embedded iframe that might contain the actual menu
    const iframeSrc = $("iframe[src*='menu'], iframe[src*='dining']").attr("src");
    if (iframeSrc) {
      // If there's an iframe, fetch its content separately
      try {
        const iframeUrl = iframeSrc.startsWith("http")
          ? iframeSrc
          : new URL(iframeSrc, config.sourceUrl).toString();
        const iframeRes = await fetchWithRetry(iframeUrl);
        if (iframeRes.ok) {
          const iframeHtml = await iframeRes.text();
          const $iframe = cheerio.load(iframeHtml);
          parseMenuFromDom($iframe, items);
        }
      } catch (err) {
        console.warn(`[pomona] Failed to fetch iframe content:`, err);
      }
    }

    // Also try parsing the main page
    if (items.length === 0) {
      parseMenuFromDom($, items);
    }

    // Look for JSON-LD or embedded script data
    if (items.length === 0) {
      $("script").each((_i, el) => {
        const scriptText = $(el).html() || "";
        if (scriptText.includes("menuItems") || scriptText.includes("menu_items")) {
          try {
            const jsonMatch = scriptText.match(/(?:menuItems|menu_items)\s*[:=]\s*(\[[\s\S]*?\])/);
            if (jsonMatch) {
              const menuData = JSON.parse(jsonMatch[1]);
              if (Array.isArray(menuData)) {
                for (const item of menuData) {
                  const name = cleanItemName(
                    (item.name || item.title || "").toString()
                  );
                  if (!name) continue;
                  items.push({
                    name,
                    station: (item.station || item.category || "").toString().toLowerCase() || null,
                    mealPeriod: guessMealPeriod(item.meal || item.mealPeriod || "lunch"),
                    description: item.description || null,
                    dietaryFlags: [],
                    nutrition: {
                      servingLabel: "1 serving",
                      calories: null,
                      proteinG: null,
                      carbsG: null,
                      fatG: null,
                      fiberG: null,
                      sodiumMg: null,
                      sourceType: "unavailable",
                    },
                    externalId: null,
                  });
                }
              }
            }
          } catch {
            // Not valid JSON, skip
          }
        }
      });
    }

    if (items.length === 0) {
      console.warn(
        `[pomona] No items found for ${config.name} on ${dateStr}. ` +
          `Pomona's menu likely loads dynamically via JavaScript. ` +
          `Consider using a headless browser or identifying the API endpoint.`
      );
    }
  } catch (err) {
    console.error(`[pomona] Error parsing ${config.name}:`, err);
  }

  return items;
}

function parseMenuFromDom(
  $: cheerio.CheerioAPI,
  items: ParsedMenuItem[]
): void {
  let currentMeal: MealPeriod = "lunch";
  let currentStation: string | null = null;

  $("h2, h3, h4, li, .menu-item, [class*='menu-item']").each((_i, el) => {
    const $el = $(el);
    const tag = $el.prop("tagName")?.toLowerCase();
    const text = $el.text().trim();

    if (tag === "h2") {
      const meal = guessMealPeriod(text);
      if (meal !== currentMeal || POMONA_MEAL_MAP[text.toLowerCase()]) {
        currentMeal = meal;
      }
      return;
    }

    if (tag === "h3" || tag === "h4") {
      currentStation = text.toLowerCase() || null;
      return;
    }

    const name = cleanItemName(text.split("\n")[0]);
    if (!name || name.length < 3) return;
    // Skip headings and non-food items
    if (name.toLowerCase().includes("hours") || name.toLowerCase().includes("closed")) return;

    items.push({
      name,
      station: currentStation,
      mealPeriod: currentMeal,
      description: null,
      dietaryFlags: [],
      nutrition: {
        servingLabel: "1 serving",
        calories: null,
        proteinG: null,
        carbsG: null,
        fatG: null,
        fiberG: null,
        sodiumMg: null,
        sourceType: "unavailable",
      },
      externalId: null,
    });
  });
}
