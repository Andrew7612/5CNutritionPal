import type { NutritionSourceType } from "@/lib/types/nutrition";

const BADGE_STYLES: Record<NutritionSourceType, { bg: string; text: string; label: string }> = {
  official: { bg: "bg-accent/10", text: "text-accent", label: "Official" },
  estimated: { bg: "bg-carbs/10", text: "text-carbs", label: "Estimated" },
  unavailable: { bg: "bg-bg-warm", text: "text-text-light", label: "No data" },
};

export default function NutritionBadge({ sourceType }: { sourceType: NutritionSourceType }) {
  const style = BADGE_STYLES[sourceType];
  return (
    <span className={`inline-flex items-center text-[10px] px-2 py-0.5 rounded-full font-semibold uppercase tracking-wide ${style.bg} ${style.text}`}>
      {style.label}
    </span>
  );
}
