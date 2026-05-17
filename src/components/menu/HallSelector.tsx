"use client";

import { motion } from "framer-motion";
import type { DiningHall } from "@/lib/types/nutrition";

interface HallSelectorProps {
  halls: DiningHall[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

const COLLEGE_COLORS: Record<string, string> = {
  Pomona: "from-[#0057b8] to-[#2980d4]",
  "Harvey Mudd": "from-[#c8a951] to-[#d4b96a]",
  CMC: "from-[#8b1a2d] to-[#a52e44]",
  Scripps: "from-[#2d6a4f] to-[#40916c]",
  Pitzer: "from-[#f4845f] to-[#f79d7d]",
};

const COLLEGE_ORDER = ["Pomona", "Harvey Mudd", "CMC", "Scripps", "Pitzer"];

export default function HallSelector({ halls, selectedId, onSelect }: HallSelectorProps) {
  const grouped = COLLEGE_ORDER.map((college) => ({
    college,
    halls: halls.filter((h) => h.college === college),
  })).filter((g) => g.halls.length > 0);

  return (
    <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-hide">
      {grouped.map((group) =>
        group.halls.map((hall) => {
          const active = selectedId === hall.id;
          return (
            <motion.button
              key={hall.id}
              onClick={() => onSelect(hall.id)}
              whileHover={{ scale: 1.03, y: -1 }}
              whileTap={{ scale: 0.96 }}
              className={`relative flex-shrink-0 px-4 py-2.5 rounded-xl text-sm font-medium transition-all border overflow-hidden ${
                active
                  ? "text-white border-transparent shadow-lg"
                  : "glass-card text-text hover:border-primary/20"
              }`}
            >
              {active && (
                <motion.div
                  layoutId="hallBg"
                  className={`absolute inset-0 bg-gradient-to-br ${COLLEGE_COLORS[hall.college] ?? "from-primary to-primary-dark"}`}
                  transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                  style={{ boxShadow: "0 4px 20px rgba(0,0,0,0.15)" }}
                />
              )}
              <span className="relative z-10 block font-bold">{hall.name}</span>
              <span className={`relative z-10 block text-[10px] mt-0.5 font-medium ${active ? "text-white/80" : "text-text-muted"}`}>
                {hall.college}
              </span>
            </motion.button>
          );
        })
      )}
    </div>
  );
}
