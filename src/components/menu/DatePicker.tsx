"use client";

import { addDays, formatDateDisplay, isToday } from "@/lib/utils/dates";

interface DatePickerProps {
  selectedDate: string;
  onSelect: (date: string) => void;
}

export default function DatePicker({ selectedDate, onSelect }: DatePickerProps) {
  const dates = Array.from({ length: 7 }, (_, i) => addDays(selectedDate, i - 3));

  return (
    <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-4 px-4 scrollbar-hide">
      {dates.map((d) => {
        const active = d === selectedDate;
        const today = isToday(d);
        return (
          <button
            key={d}
            onClick={() => onSelect(d)}
            className={`flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
              active
                ? "bg-primary text-white border-primary"
                : "bg-card border-border text-text hover:border-primary/40"
            }`}
          >
            {today ? "Today" : formatDateDisplay(d)}
          </button>
        );
      })}
    </div>
  );
}
