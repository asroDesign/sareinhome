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
] as const;
export const ACTIVITY_KIND_KEYS = new Set<string>(ACTIVITY_KINDS.map((k) => k.key));
/** Kinds that can carry a due time and send an SMS to the agent. */
export const ALARM_KINDS = new Set(["task", "reminder", "meeting"]);
