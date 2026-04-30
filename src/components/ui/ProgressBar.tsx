"use client";

interface ProgressBarProps {
  value: number;
  max: number;
  color?: string;
  label: string;
  unit?: string;
  showValues?: boolean;
}

export default function ProgressBar({
  value,
  max,
  color = "bg-primary",
  label,
  unit = "g",
  showValues = true,
}: ProgressBarProps) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;

  return (
    <div className="space-y-1">
      <div className="flex justify-between text-sm">
        <span className="font-medium">{label}</span>
        {showValues && (
          <span className="text-text-muted">
            {Math.round(value)}{unit} / {Math.round(max)}{unit}
          </span>
        )}
      </div>
      <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
