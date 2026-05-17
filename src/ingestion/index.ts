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
  college: string;
  provider: string;
  itemsFound: number;
  itemsUpserted: number;
  instancesCreated: number;
  errors: string[];
  durationMs: number;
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

  console.log(`[ingestion] Starting ingestion for ${halls.length} halls on ${date.toLocaleDateString("en-CA")}`);
  const results: IngestionResult[] = [];

  for (const hall of halls) {
    const start = Date.now();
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
      college: hall.college,
      provider: hall.provider,
      itemsFound: 0,
      itemsUpserted: 0,
      instancesCreated: 0,
      errors: [],
      durationMs: 0,
    };

    const parser = PROVIDER_PARSERS[hall.provider];
    if (!parser) {
      result.errors.push(`No parser for provider: ${hall.provider}`);
      result.durationMs = Date.now() - start;
      results.push(result);
      continue;
    }

    try {
      console.log(`[ingestion] Parsing ${hall.name} (${hall.college}, ${hall.provider})...`);
      const parsedItems = await parser(config, date);
      result.itemsFound = parsedItems.length;

      if (parsedItems.length === 0) {
        result.errors.push("No items parsed from source");
        result.durationMs = Date.now() - start;
        results.push(result);
        continue;
      }

      for (const parsed of parsedItems) {
        try {
          await upsertMenuItem(supabase, hall.id, parsed, date);
          result.itemsUpserted++;
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          result.errors.push(`Failed to upsert "${parsed.name}": ${msg}`);
        }
      }

      result.instancesCreated = result.itemsUpserted;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      result.errors.push(`Parser error: ${msg}`);
    }

    result.durationMs = Date.now() - start;
    results.push(result);
    console.log(
      `[ingestion] ${hall.name}: found=${result.itemsFound} upserted=${result.itemsUpserted} ` +
      `errors=${result.errors.length} (${result.durationMs}ms)`
    );
  }

  const totalFound = results.reduce((s, r) => s + r.itemsFound, 0);
  const totalUpserted = results.reduce((s, r) => s + r.itemsUpserted, 0);
  console.log(`[ingestion] Complete: ${totalFound} found, ${totalUpserted} upserted across ${results.length} halls`);

  return results;
}

async function upsertMenuItem(
  supabase: SupabaseClient,
  hallId: string,
  parsed: ParsedMenuItem,
  date: Date
): Promise<void> {
  const dateStr = date.toLocaleDateString("en-CA");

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
