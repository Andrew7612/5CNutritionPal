import type { SupabaseClient } from "@supabase/supabase-js";
import type { DiningHallConfig, ParsedMenuItem, ProviderParser } from "./types";
import { parseBonAppetit } from "./providers/bon-appetit";
import { parseSodexo } from "./providers/sodexo";
import { parsePomona } from "./providers/pomona";

const PROVIDER_PARSERS: Record<string, ProviderParser> = {
  bon_appetit: parseBonAppetit,
  sodexo: parseSodexo,
  pomona: parsePomona,
};

export interface IngestionResult {
  hall: string;
  itemsFound: number;
  itemsUpserted: number;
  instancesCreated: number;
  errors: string[];
}

export async function runIngestion(
  supabase: SupabaseClient,
  date: Date,
  hallIds?: string[]
): Promise<IngestionResult[]> {
  let query = supabase.from("dining_halls").select("*");
  if (hallIds && hallIds.length > 0) {
    query = query.in("id", hallIds);
  }

  const { data: halls, error } = await query;
  if (error || !halls) {
    console.error("[ingestion] Failed to load dining halls:", error);
    return [];
  }

  const results: IngestionResult[] = [];

  for (const hall of halls) {
    const config: DiningHallConfig = {
      id: hall.id,
      name: hall.name,
      college: hall.college,
      provider: hall.provider,
      providerCafeId: hall.provider_cafe_id,
      sourceUrl: hall.source_url,
    };

    const result: IngestionResult = {
      hall: hall.name,
      itemsFound: 0,
      itemsUpserted: 0,
      instancesCreated: 0,
      errors: [],
    };

    const parser = PROVIDER_PARSERS[hall.provider];
    if (!parser) {
      result.errors.push(`No parser for provider: ${hall.provider}`);
      results.push(result);
      continue;
    }

    try {
      console.log(`[ingestion] Parsing ${hall.name} (${hall.provider})...`);
      const parsedItems = await parser(config, date);
      result.itemsFound = parsedItems.length;

      if (parsedItems.length === 0) {
        result.errors.push("No items parsed from source");
        results.push(result);
        continue;
      }

      // Upsert menu items and create instances
      for (const parsed of parsedItems) {
        try {
          await upsertMenuItem(supabase, hall.id, parsed, date);
          result.itemsUpserted++;
        } catch (err) {
          result.errors.push(`Failed to upsert "${parsed.name}": ${err}`);
        }
      }

      result.instancesCreated = result.itemsUpserted;
    } catch (err) {
      result.errors.push(`Parser error: ${err}`);
    }

    results.push(result);
    console.log(
      `[ingestion] ${hall.name}: found=${result.itemsFound} upserted=${result.itemsUpserted} errors=${result.errors.length}`
    );
  }

  return results;
}

async function upsertMenuItem(
  supabase: SupabaseClient,
  hallId: string,
  parsed: ParsedMenuItem,
  date: Date
): Promise<void> {
  const dateStr = date.toLocaleDateString("en-CA");

  // Upsert the menu item
  const { data: menuItem, error: itemError } = await supabase
    .from("menu_items")
    .upsert(
      {
        dining_hall_id: hallId,
        name: parsed.name,
        station: parsed.station,
        description: parsed.description,
        dietary_flags: parsed.dietaryFlags,
        external_id: parsed.externalId,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "dining_hall_id,name,station" }
    )
    .select("id")
    .single();

  if (itemError || !menuItem) {
    throw new Error(`menu_items upsert failed: ${itemError?.message}`);
  }

  // Upsert nutrition facts
  const n = parsed.nutrition;
  await supabase.from("nutrition_facts").upsert(
    {
      menu_item_id: menuItem.id,
      serving_label: n.servingLabel,
      calories: n.calories,
      protein_g: n.proteinG,
      carbs_g: n.carbsG,
      fat_g: n.fatG,
      fiber_g: n.fiberG,
      sodium_mg: n.sodiumMg,
      source_type: n.sourceType,
      last_updated_at: new Date().toISOString(),
    },
    { onConflict: "menu_item_id" }
  );

  // Create menu instance for the date + meal period (ignore conflict = already exists)
  await supabase.from("menu_instances").upsert(
    {
      menu_item_id: menuItem.id,
      dining_hall_id: hallId,
      date: dateStr,
      meal_period: parsed.mealPeriod,
    },
    { onConflict: "menu_item_id,dining_hall_id,date,meal_period" }
  );
}
