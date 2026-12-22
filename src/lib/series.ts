/**
 * Helpers to build chart-ready 7-day series from raw SQL day-buckets.
 * Returns points ordered oldest → newest with Persian weekday labels.
 */
export type DayBucket = { day: string; value: number; second?: number };

const faDay = new Intl.DateTimeFormat("fa-IR", { weekday: "short" });

export function last7Days(): Date[] {
  const days: Date[] = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    days.push(d);
  }
  return days;
}

export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function fillSeries<T>(
  buckets: DayBucket[],
  map: (label: string, b: DayBucket) => T,
): T[] {
  const byDay = new Map(buckets.map((b) => [b.day, b]));
  return last7Days().map((d) => {
    const key = dayKey(d);
    return map(faDay.format(d), byDay.get(key) ?? { day: key, value: 0, second: 0 });
  });
}
