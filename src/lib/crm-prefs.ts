// Validation of client preferences and follow-up fields (server side).
import { DEAL_TYPE_KEYS } from "@/lib/crm-constants";
import { parseTehranDateTime } from "@/lib/viewings";

export type PrefsInput = {
  dealType?: string | null;
  cityId?: number | null;
  budgetMax?: number | null;
  roomsMin?: number | null;
  areaMin?: number | null;
  nextActionAt?: Date | null;
  nextAction?: string | null;
};

const int = (v: unknown) => (typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v.replace(/[,٬\s]/g, "")) : NaN);

/** Reads only the keys present in `data`. Returns an error message for the first invalid value. */
export function parsePrefs(data: Record<string, unknown>): { ok: true; values: PrefsInput } | { ok: false; error: string } {
  const values: PrefsInput = {};
  if ("dealType" in data) {
    if (data.dealType === null || data.dealType === "") values.dealType = null;
    else if (typeof data.dealType === "string" && DEAL_TYPE_KEYS.has(data.dealType)) values.dealType = data.dealType;
    else return { ok: false, error: "نوع معامله نامعتبر است." };
  }
  if ("cityId" in data) {
    if (data.cityId === null || data.cityId === "") values.cityId = null;
    else {
      const n = int(data.cityId);
      if (!Number.isSafeInteger(n) || n < 1) return { ok: false, error: "شهر نامعتبر است." };
      values.cityId = n;
    }
  }
  for (const [key, max, label] of [["budgetMax", 1_000_000_000_000, "بودجه"], ["roomsMin", 30, "تعداد اتاق"], ["areaMin", 10_000, "متراژ"]] as const) {
    if (!(key in data)) continue;
    if (data[key] === null || data[key] === "") { values[key] = null; continue; }
    const n = int(data[key]);
    if (!Number.isSafeInteger(n) || n < 0 || n > max) return { ok: false, error: `${label} نامعتبر است.` };
    values[key] = n;
  }
  if ("nextActionAt" in data) {
    if (data.nextActionAt === null || data.nextActionAt === "") values.nextActionAt = null;
    else {
      const d = parseTehranDateTime(data.nextActionAt);
      if (!d) return { ok: false, error: "زمان پیگیری بعدی نامعتبر است." };
      values.nextActionAt = d;
    }
  }
  if ("nextAction" in data) {
    values.nextAction = typeof data.nextAction === "string" && data.nextAction.trim() ? data.nextAction.trim().slice(0, 200) : null;
  }
  return { ok: true, values };
}
