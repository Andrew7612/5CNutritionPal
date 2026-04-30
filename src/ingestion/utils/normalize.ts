import type { NutritionSourceType } from "@/lib/types/nutrition";

export function classifyNutritionSource(
  calories: number | null,
  proteinG: number | null,
  carbsG: number | null,
  fatG: number | null,
  isOfficialSource: boolean
): NutritionSourceType {
  if (calories == null && proteinG == null && carbsG == null && fatG == null) {
    return "unavailable";
  }
  return isOfficialSource ? "official" : "estimated";
}

export function parseNumber(value: string | number | null | undefined): number | null {
  if (value == null || value === "") return null;
  const num = typeof value === "string" ? parseFloat(value) : value;
  return isNaN(num) ? null : num;
}

export function cleanItemName(name: string): string {
  return name
    .replace(/\s+/g, " ")
    .replace(/^\s+|\s+$/g, "")
    .replace(/\(v\)|\(vg\)/gi, "")
    .trim();
}
