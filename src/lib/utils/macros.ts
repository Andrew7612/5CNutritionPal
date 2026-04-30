import type { MealLogItem, DailyTotals } from "@/lib/types/nutrition";

export function computeDailyTotals(items: MealLogItem[]): DailyTotals {
  return items.reduce(
    (acc, item) => ({
      calories: acc.calories + (item.calories ?? 0) * item.servingQty,
      proteinG: acc.proteinG + (item.proteinG ?? 0) * item.servingQty,
      carbsG: acc.carbsG + (item.carbsG ?? 0) * item.servingQty,
      fatG: acc.fatG + (item.fatG ?? 0) * item.servingQty,
    }),
    { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 }
  );
}

export function scaleNutrition(
  baseCalories: number | null,
  baseProtein: number | null,
  baseCarbs: number | null,
  baseFat: number | null,
  qty: number
) {
  return {
    calories: baseCalories != null ? baseCalories * qty : null,
    proteinG: baseProtein != null ? baseProtein * qty : null,
    carbsG: baseCarbs != null ? baseCarbs * qty : null,
    fatG: baseFat != null ? baseFat * qty : null,
  };
}

export function formatNumber(n: number | null, decimals = 0): string {
  if (n == null) return "—";
  return n.toFixed(decimals);
}

export function progressPercent(current: number, target: number | null): number {
  if (!target || target <= 0) return 0;
  return Math.min(Math.round((current / target) * 100), 100);
}
