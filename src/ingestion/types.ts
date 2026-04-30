import type { MealPeriod, NutritionSourceType } from "@/lib/types/nutrition";

export interface DiningHallConfig {
  id: string;
  name: string;
  college: string;
  provider: string;
  providerCafeId: string | null;
  sourceUrl: string;
}

export interface ParsedMenuItem {
  name: string;
  station: string | null;
  mealPeriod: MealPeriod;
  description: string | null;
  dietaryFlags: string[];
  nutrition: {
    servingLabel: string;
    calories: number | null;
    proteinG: number | null;
    carbsG: number | null;
    fatG: number | null;
    fiberG: number | null;
    sodiumMg: number | null;
    sourceType: NutritionSourceType;
  };
  externalId: string | null;
}

export type ProviderParser = (
  hallConfig: DiningHallConfig,
  date: Date
) => Promise<ParsedMenuItem[]>;
