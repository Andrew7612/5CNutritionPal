export type NutritionSourceType = "official" | "estimated" | "unavailable";

export type MealPeriod =
  | "breakfast"
  | "lunch"
  | "dinner"
  | "brunch"
  | "late_night"
  | "snack";

export type Provider = "bon_appetit" | "sodexo" | "pomona";

export interface DiningHall {
  id: string;
  name: string;
  college: string;
  provider: Provider;
  providerCafeId: string | null;
  sourceUrl: string;
}

export interface NutritionFact {
  servingLabel: string;
  calories: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  fiberG?: number | null;
  sodiumMg?: number | null;
  sourceType: NutritionSourceType;
  sourceUrl?: string | null;
}

export interface MenuItem {
  id: string;
  diningHallId: string;
  name: string;
  description: string | null;
  station: string | null;
  dietaryFlags: string[];
  nutrition: NutritionFact | null;
}

export interface MenuInstance {
  id: string;
  menuItemId: string;
  diningHallId: string;
  date: string;
  mealPeriod: MealPeriod;
  menuItem: MenuItem;
}

export interface MealLogItem {
  id: string;
  mealLogId: string;
  menuItemId: string | null;
  mealPeriod: MealPeriod;
  itemName: string;
  servingLabel: string;
  servingQty: number;
  calories: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  sourceType: NutritionSourceType;
  loggedAt: string;
}

export interface MealLog {
  id: string;
  userId: string;
  date: string;
  items: MealLogItem[];
}

export interface UserGoals {
  id: string;
  userId: string;
  calorieTarget: number | null;
  proteinGTarget: number | null;
  carbsGTarget: number | null;
  fatGTarget: number | null;
  effectiveFrom: string;
}

export interface DailyTotals {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export const MEAL_PERIOD_ORDER: MealPeriod[] = [
  "breakfast",
  "brunch",
  "lunch",
  "dinner",
  "late_night",
  "snack",
];

export const MEAL_PERIOD_LABELS: Record<MealPeriod, string> = {
  breakfast: "Breakfast",
  brunch: "Brunch",
  lunch: "Lunch",
  dinner: "Dinner",
  late_night: "Late Night",
  snack: "Snack",
};
