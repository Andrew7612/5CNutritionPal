import type { NutritionSourceType } from "@/lib/types/nutrition";

const BADGE_STYLES: Record<NutritionSourceType, { bg: string; text: string; label: string }> = {
  official: { bg: "bg-green-50", text: "text-green-700", label: "Official" },
  estimated: { bg: "bg-amber-50", text: "text-amber-700", label: "Estimated" },
  unavailable: { bg: "bg-gray-100", text: "text-gray-500", label: "No data" },
};

export default function NutritionBadge({ sourceType }: { sourceType: NutritionSourceType }) {
  const style = BADGE_STYLES[sourceType];
  return (
    <span className={`inline-flex items-center text-xs px-2 py-0.5 rounded-full font-medium ${style.bg} ${style.text}`}>
      {style.label}
    </span>
  );
}
