/**
 * Helpers to build chart-ready 7-day series from raw SQL day-buckets.
 * Returns points ordered oldest → newest with Persian weekday labels.
 */
import { gregorianToJalali, JALALI_MONTHS } from "@/lib/jalali";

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

/** "1405-10" for a "YYYY-MM-DD" Gregorian day. */
export function jalaliMonthKey(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  const j = gregorianToJalali(y, m, d);
  return `${j.jy}-${j.jm}`;
}

/** The last `count` Jalali months, oldest first, ending with the current one. */
export function lastJalaliMonths(count: number, now = new Date()): { key: string; label: string; year: number }[] {
  const today = gregorianToJalali(now.getFullYear(), now.getMonth() + 1, now.getDate());
  return Array.from({ length: count }, (_, i) => {
    const offset = today.jy * 12 + (today.jm - 1) - (count - 1 - i);
    const year = Math.floor(offset / 12);
    const month = (offset % 12) + 1;
    return { key: `${year}-${month}`, label: JALALI_MONTHS[month - 1], year };
  });
}

/** Whole-percent change; 100 when growing from zero, 0 when both are empty. */
export function growth(current: number, previous: number): number {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
}
