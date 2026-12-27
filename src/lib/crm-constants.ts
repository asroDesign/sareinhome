// Shared by server and client code: keep this file free of database imports.

export const CRM_CATEGORIES = [
  { key: "new", label: "جدید", tone: "neutral" },
  { key: "visited", label: "بازدید کرده", tone: "info" },
  { key: "interested", label: "علاقه‌مند", tone: "primary" },
  { key: "negotiating", label: "در حال مذاکره", tone: "warning" },
  { key: "won", label: "موفق", tone: "success" },
  { key: "lost", label: "منصرف", tone: "error" },
] as const;
export type CrmCategory = (typeof CRM_CATEGORIES)[number]["key"];
export const CRM_CATEGORY_KEYS = new Set<string>(CRM_CATEGORIES.map((c) => c.key));

export const ACTIVITY_KINDS = [
  { key: "note", label: "یادداشت" },
  { key: "task", label: "تسک" },
  { key: "reminder", label: "آلارم پیگیری" },
  { key: "meeting", label: "قرار ملاقات" },
  { key: "call", label: "تماس" },
  { key: "message", label: "پیام" },
] as const;
export const ACTIVITY_KIND_KEYS = new Set<string>(ACTIVITY_KINDS.map((k) => k.key));
/** Kinds that can carry a due time and send an SMS to the agent. */
export const ALARM_KINDS = new Set(["task", "reminder", "meeting"]);

export const DEAL_TYPES = [
  { key: "sale", label: "خرید / فروش" },
  { key: "rent", label: "اجاره" },
  { key: "mortgage", label: "رهن" },
  { key: "daily", label: "اجاره روزانه" },
] as const;
export const DEAL_TYPE_KEYS = new Set<string>(DEAL_TYPES.map((d) => d.key));

/** Result of a call or message, shown on the timeline. */
export const CONTACT_OUTCOMES = [
  { key: "answered", label: "پاسخ داد" },
  { key: "no_answer", label: "پاسخ نداد" },
  { key: "callback", label: "خواست بعداً تماس بگیرید" },
  { key: "interested", label: "علاقه نشان داد" },
  { key: "visit_set", label: "قرار بازدید گذاشت" },
  { key: "not_interested", label: "علاقه‌ای ندارد" },
] as const;
export const CONTACT_OUTCOME_KEYS = new Set<string>(CONTACT_OUTCOMES.map((o) => o.key));
export const CONTACT_OUTCOME_LABEL = Object.fromEntries(CONTACT_OUTCOMES.map((o) => [o.key, o.label]));

/** Days without contact after which an active client is flagged for follow-up. */
export const STALE_CONTACT_DAYS = 7;

/** tel: and WhatsApp links for an Iranian mobile (09xxxxxxxxx). Returns null when the number is not usable. */
export function phoneLinks(phone: string | null | undefined): { tel: string; wa: string } | null {
  const digits = (phone ?? "").replace(/\D/g, "");
  const m = digits.match(/^0?(9\d{9})$/);
  if (!m) return null;
  return { tel: `tel:+98${m[1]}`, wa: `https://wa.me/98${m[1]}` };
}
