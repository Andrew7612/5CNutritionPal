"use client";

import type { DiningHall } from "@/lib/types/nutrition";

interface HallSelectorProps {
  halls: DiningHall[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

const COLLEGE_ORDER = ["Pomona", "Harvey Mudd", "CMC", "Scripps", "Pitzer"];

export default function HallSelector({ halls, selectedId, onSelect }: HallSelectorProps) {
  const grouped = COLLEGE_ORDER.map((college) => ({
    college,
    halls: halls.filter((h) => h.college === college),
  })).filter((g) => g.halls.length > 0);

  return (
    <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-hide">
      {grouped.map((group) =>
        group.halls.map((hall) => (
          <button
            key={hall.id}
            onClick={() => onSelect(hall.id)}
            className={`flex-shrink-0 px-3 py-2 rounded-lg text-sm font-medium transition-colors border ${
              selectedId === hall.id
                ? "bg-primary text-white border-primary"
                : "bg-card border-border text-text hover:border-primary/40"
            }`}
          >
            <div>{hall.name}</div>
            <div className={`text-xs ${selectedId === hall.id ? "text-white/70" : "text-text-muted"}`}>
              {hall.college}
            </div>
          </button>
        ))
      )}
    </div>
  );
}
