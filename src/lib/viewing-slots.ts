// Pure scheduling helpers for viewings. No database or framework imports, so they can be tested alone.
// Tehran has no DST: local time is always UTC+03:30.
import { parseTehranDateTime } from "@/lib/viewings";

const TEHRAN_OFFSET_MIN = 210;
export const SLOT_LEAD_MS = 30 * 60_000; // visits must be booked at least 30 minutes ahead
export const SLOT_HORIZON_DAYS = 60; // and at most 60 days ahead
export const SLOT_PICKER_DAYS = 14; // days shown in the visitor's slot picker

export type AvailabilityRule = { weekday: number; startMinute: number; endMinute: number; slotMinutes: number };

/** Iranian week index: 0 = Saturday … 6 = Friday. */
export function iranWeekday(jsDay: number): number {
  return (jsDay + 1) % 7;
}

/** Local Tehran wall-clock parts of an instant. */
export function tehranParts(instant: Date) {
  const local = new Date(instant.getTime() + TEHRAN_OFFSET_MIN * 60_000);
  return {
    year: local.getUTCFullYear(),
    month: local.getUTCMonth(),
    day: local.getUTCDate(),
    weekday: iranWeekday(local.getUTCDay()),
    minute: local.getUTCHours() * 60 + local.getUTCMinutes(),
  };
}

/** Whether an instant falls on one of the owner's rules, aligned to the slot grid. */
export function fitsAvailability(rules: AvailabilityRule[], instant: Date): boolean {
  const p = tehranParts(instant);
  return rules.some((r) => {
    if (r.weekday !== p.weekday) return false;
    if (p.minute < r.startMinute || p.minute >= r.endMinute) return false;
    return (p.minute - r.startMinute) % r.slotMinutes === 0;
  });
}

/**
 * Open slots for the next `days` Tehran days, as UTC instants. Booked instants (ISO strings) are skipped.
 * Returns [] when the owner has no rules.
 */
export function openSlots(rules: AvailabilityRule[], now: Date, booked: Set<number>, days = SLOT_PICKER_DAYS) {
  const today = tehranParts(now);
  const out: { at: string; dayKey: string; minute: number }[] = [];
  if (rules.length === 0) return out;
  const earliest = now.getTime() + SLOT_LEAD_MS;
  const latest = now.getTime() + SLOT_HORIZON_DAYS * 86_400_000;
  for (let i = 0; i < days; i++) {
    const midnightUtc = Date.UTC(today.year, today.month, today.day + i) - TEHRAN_OFFSET_MIN * 60_000;
    const weekday = iranWeekday(new Date(midnightUtc + TEHRAN_OFFSET_MIN * 60_000).getUTCDay());
    const dayKey = new Date(midnightUtc + TEHRAN_OFFSET_MIN * 60_000).toISOString().slice(0, 10);
    for (const r of rules) {
      if (r.weekday !== weekday) continue;
      for (let m = r.startMinute; m + r.slotMinutes <= r.endMinute; m += r.slotMinutes) {
        const t = midnightUtc + m * 60_000;
        if (t < earliest || t > latest || booked.has(t)) continue;
        out.push({ at: new Date(t).toISOString(), dayKey, minute: m });
      }
    }
  }
  return out.sort((a, b) => a.at.localeCompare(b.at));
}

/** Validates a datetime-local value against the rules and the lead/horizon limits. Returns an error message or null. */
export function validateRequestedTime(when: Date | null, rules: AvailabilityRule[], now: Date): string | null {
  if (!when) return "زمان بازدید را انتخاب کنید.";
  if (when.getTime() < now.getTime() + SLOT_LEAD_MS) return "زمان بازدید باید حداقل ۳۰ دقیقه بعد از اکنون باشد.";
  if (when.getTime() > now.getTime() + SLOT_HORIZON_DAYS * 86_400_000) return "قرار بازدید تا ۶۰ روز آینده قابل ثبت است.";
  if (rules.length > 0 && !fitsAvailability(rules, when)) return "این زمان در ساعت‌های بازدید مالک نیست. یکی از زمان‌های آزاد را انتخاب کنید.";
  return null;
}

/** Parses an ISO instant or a Tehran datetime-local value. */
export function parseAnyTime(value: unknown): Date | null {
  if (typeof value !== "string") return null;
  const local = parseTehranDateTime(value);
  if (local) return local;
  const iso = new Date(value);
  return Number.isNaN(iso.getTime()) ? null : iso;
}

/** Validates an availability payload. Returns cleaned rules or an error. */
export function cleanRules(input: unknown): { ok: true; rules: AvailabilityRule[] } | { ok: false; error: string } {
  if (!Array.isArray(input)) return { ok: false, error: "ساعت‌های بازدید نامعتبر است." };
  if (input.length > 21) return { ok: false, error: "حداکثر ۲۱ بازهٔ زمانی مجاز است." };
  const rules: AvailabilityRule[] = [];
  for (const raw of input as Record<string, unknown>[]) {
    const weekday = Number(raw?.weekday), startMinute = Number(raw?.startMinute), endMinute = Number(raw?.endMinute);
    const slotMinutes = Number(raw?.slotMinutes ?? 30);
    if (![weekday, startMinute, endMinute, slotMinutes].every(Number.isInteger)) return { ok: false, error: "مقادیر ساعت‌ها باید عدد صحیح باشند." };
    if (weekday < 0 || weekday > 6) return { ok: false, error: "روز هفته نامعتبر است." };
    if (startMinute < 0 || endMinute > 24 * 60 || startMinute >= endMinute) return { ok: false, error: "بازهٔ ساعت نامعتبر است." };
    if (![15, 30, 60, 90, 120].includes(slotMinutes)) return { ok: false, error: "طول هر بازدید باید ۱۵، ۳۰، ۶۰، ۹۰ یا ۱۲۰ دقیقه باشد." };
    if ((endMinute - startMinute) % slotMinutes !== 0) return { ok: false, error: "بازهٔ ساعت باید مضرب طول بازدید باشد." };
    rules.push({ weekday, startMinute, endMinute, slotMinutes });
  }
  return { ok: true, rules };
}

export const WEEKDAY_LABELS = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];

export function minuteLabel(m: number): string {
  const h = Math.floor(m / 60), mm = m % 60;
  return `${String(h).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}
