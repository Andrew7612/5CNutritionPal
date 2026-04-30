export function todayString(): string {
  return new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD in local tz
}

export function formatDateDisplay(dateStr: string): string {
  const d = new Date(dateStr + "T12:00:00");
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr + "T12:00:00");
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString("en-CA");
}

export function isToday(dateStr: string): boolean {
  return dateStr === todayString();
}
