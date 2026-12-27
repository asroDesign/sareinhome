/** Iran has no daylight saving time, so local form values are always UTC+03:30. */
const TEHRAN_OFFSET = "+03:30";

/** Parses a datetime-local value ("YYYY-MM-DDTHH:mm") entered in Tehran time. */
export function parseTehranDateTime(value: unknown): Date | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const date = new Date(`${value}:00${TEHRAN_OFFSET}`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Formats a stored instant as Persian date and time in Tehran. */
export function formatTehran(date: Date | string): string {
  return new Date(date).toLocaleString("fa-IR", {
    timeZone: "Asia/Tehran", dateStyle: "medium", timeStyle: "short",
  });
}

/** How long before a visit the reminder is sent. */
export const VIEWING_REMINDER_LEAD_MINUTES = 60;
/** Reminders older than this are dropped instead of sent late (e.g. after an outage). */
export const REMINDER_MAX_LATE_HOURS = 6;

/** Instant of Tehran midnight `offsetDays` after the Tehran calendar day of `now`. */
export function tehranDayStart(now: Date, offsetDays: number): Date {
  const local = new Date(now.getTime() + 210 * 60_000);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + offsetDays) - 210 * 60_000);
}
