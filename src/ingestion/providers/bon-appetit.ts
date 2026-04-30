import * as cheerio from "cheerio";
import type { DiningHallConfig, ParsedMenuItem } from "../types";
import type { MealPeriod } from "@/lib/types/nutrition";
import { fetchWithRetry, formatDateParam } from "../utils/http";
import { cleanItemName, parseNumber } from "../utils/normalize";

/**
 * Bon Appétit parser for CMC Collins, Pitzer McConnell, Scripps Malott.
 *
 * Strategy:
 * 1. Scrape the HTML page from the cafe site for the given date
 * 2. Parse meal periods, stations, and items from the DOM
 * 3. Extract calorie annotations and nutrition info where available
 *
 * The BA sites organize menus by meal period (tabs) and station (headers).
 * Items with nutrition show "### cal." next to the name. Detailed nutrition
 * is available via a click-expand panel per item.
 *
 * NOTE: BA site structure may change. If scraping breaks, check:
 * - Whether the site switched to a new SPA framework
 * - Whether HTML class names for menu items changed
 * - Whether items are now loaded via XHR instead of SSR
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

export async function parseBonAppetit(
  config: DiningHallConfig,
  date: Date
): Promise<ParsedMenuItem[]> {
  const dateStr = formatDateParam(date);
  const items: ParsedMenuItem[] = [];

  try {
    // BA cafe sites accept a date query parameter
    const url = `${config.sourceUrl}?date=${dateStr}`;
    const response = await fetchWithRetry(url);
    if (!response.ok) {
      console.error(`[bon-appetit] Failed to fetch ${url}: ${response.status}`);
      return [];
    }

    const html = await response.text();
    const $ = cheerio.load(html);

    // BA sites organize by meal period sections. Each section has a
    // header with the meal name and station sub-sections.
    // The exact selectors depend on the current BA template version.

    // Approach: find all day-part sections
    $(".site-panel--daypart, [id*='daypart'], .c-tab__content").each((_i, section) => {
      const $section = $(section);

      // Try to get the meal period from the section header or tab label
      const sectionLabel =
        $section.find("h2, h3, .site-panel__daypart-title").first().text() ||
        $section.attr("id") ||
        "";
      const mealPeriod = guessMealPeriod(sectionLabel);

      // Find stations within this meal period
      let currentStation: string | null = null;

      $section
        .find(".site-panel--station, h3, h4, .station-title, .c-tab-station")
        .each((_j, stationEl) => {
          const tag = $(stationEl).prop("tagName")?.toLowerCase();
          if (tag === "h3" || tag === "h4" || $(stationEl).hasClass("station-title")) {
            currentStation = $(stationEl).text().trim().toLowerCase() || null;
            return;
          }

          const stationName =
            $(stationEl).find("h3, h4, .station-title").first().text().trim().toLowerCase() ||
            currentStation;

          // Find menu items within this station
          $(stationEl)
            .find(".site-panel__daypart-item, .h-menuitem, .site-panel--item, button[data-item-id]")
            .each((_k, itemEl) => {
              const $item = $(itemEl);
              const name = cleanItemName(
                $item.find(".h-menuitem-name, .site-panel__daypart-item-title, .c-menu-item__name").first().text() ||
                  $item.text()
              );

              if (!name || name.length < 2) return;

              // Extract calories if shown inline
              const calText = $item.find(".c-menu-item__calories, .site-panel__daypart-item-calories").text();
              const calMatch = calText.match(/(\d+)\s*cal/i);
              const calories = calMatch ? parseNumber(calMatch[1]) : null;

              // Check for dietary flags
              const flags: string[] = [];
              if ($item.find("[class*='vegetarian'], [alt*='vegetarian']").length) flags.push("vegetarian");
              if ($item.find("[class*='vegan'], [alt*='vegan']").length) flags.push("vegan");
              if ($item.find("[class*='gluten'], [alt*='gluten']").length) flags.push("gluten_free");

              // Description from ingredients if available
              const desc = $item.find(".site-panel__daypart-item-description, .c-menu-item__description").text().trim() || null;

              const externalId = $item.attr("data-item-id") || null;

              items.push({
                name,
                station: stationName || null,
                mealPeriod,
                description: desc,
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
                externalId,
              });
            });
        });

      // Fallback: if no station structure found, try finding items directly
      if (items.filter((i) => i.mealPeriod === mealPeriod).length === 0) {
        $section.find("button[data-item-id], .site-panel__daypart-item, .h-menuitem").each((_j, itemEl) => {
          const $item = $(itemEl);
          const name = cleanItemName(
            $item.find(".h-menuitem-name, .site-panel__daypart-item-title").first().text() ||
              $item.text()
          );
          if (!name || name.length < 2) return;

          const calText = $item.text();
          const calMatch = calText.match(/(\d+)\s*cal/i);
          const calories = calMatch ? parseNumber(calMatch[1]) : null;

          items.push({
            name,
            station: null,
            mealPeriod,
            description: null,
            dietaryFlags: [],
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
            externalId: $item.attr("data-item-id") || null,
          });
        });
      }
    });

    // If the section-based approach didn't find anything, try a flatter parse.
    // Some BA sites render all items in a single flat list with meal period labels
    // as h2/h3 headings.
    if (items.length === 0) {
      let currentMeal: MealPeriod = "lunch";
      let currentStation: string | null = null;

      $("h2, h3, h4, .site-panel__daypart-item, .h-menuitem, [class*='menu-item']").each((_i, el) => {
        const $el = $(el);
        const tag = $el.prop("tagName")?.toLowerCase();

        if (tag === "h2") {
          const text = $el.text().trim();
          if (MEAL_PERIOD_MAP[text.toLowerCase()]) {
            currentMeal = guessMealPeriod(text);
          }
          return;
        }
        if (tag === "h3") {
          currentStation = $el.text().trim().toLowerCase() || null;
          return;
        }

        const name = cleanItemName($el.text().split("\n")[0]);
        if (!name || name.length < 2) return;

        const calMatch = $el.text().match(/(\d+)\s*cal/i);
        const calories = calMatch ? parseNumber(calMatch[1]) : null;

        items.push({
          name,
          station: currentStation,
          mealPeriod: currentMeal,
          description: null,
          dietaryFlags: [],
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
    }
  } catch (err) {
    console.error(`[bon-appetit] Error parsing ${config.name}:`, err);
  }

  return items;
}
