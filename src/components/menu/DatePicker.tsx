"use client";

import { motion } from "framer-motion";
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
          <motion.button
            key={d}
            onClick={() => onSelect(d)}
            whileTap={{ scale: 0.95 }}
            className={`relative flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
              active
                ? "text-white"
                : "text-text-muted hover:text-text hover:bg-bg-warm"
            }`}
          >
            {active && (
              <motion.div
                layoutId="datePill"
                className="absolute inset-0 bg-primary rounded-full"
                transition={{ type: "spring", bounce: 0.2, duration: 0.4 }}
              />
            )}
            <span className="relative z-10">{today ? "Today" : formatDateDisplay(d)}</span>
          </motion.button>
        );
      })}
    </div>
  );
}
