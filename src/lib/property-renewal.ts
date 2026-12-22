import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { properties, propertyRenewals } from "@/db/schema";
import { notify } from "@/lib/notifications";

export { RENEWAL_PRESETS, RENEWAL_MAX_DAYS } from "./property-renewal-constants";
import { RENEWAL_MAX_DAYS } from "./property-renewal-constants";

export type RenewalInput = {
  /** Extend from max(now, current expiry) by this many days. */
  days?: number;
  /** Or set an exact new expiry (must be in the future). */
  until?: Date;
  reason?: string;
};

export function computeNewExpiry(currentExpiresAt: Date | null, input: RenewalInput, now = new Date()): Date {
  if (input.until) return input.until;
  const base = currentExpiresAt && currentExpiresAt.getTime() > now.getTime() ? currentExpiresAt : now;
  return new Date(base.getTime() + (input.days ?? 30) * 86_400_000);
}

export type RenewResult =
  | { ok: true; property: typeof properties.$inferSelect; previousExpiresAt: Date | null; restored: boolean }
  | { ok: false; status: number; error: string };

/**
 * Renew a listing's expiry independently of any package: only `expiresAt`
 * (and status, when the listing had been archived/expired) is touched.
 * Expired listings are republished from "now"; live listings stack on top
 * of their current expiry.
 */
export async function renewPropertyExpiry(
  property: typeof properties.$inferSelect,
  input: RenewalInput,
  adminId: number | null,
): Promise<RenewResult> {
  if (property.status === "draft" || property.status === "rejected" || property.status === "pending") {
    return { ok: false, status: 409, error: "فقط آگهی‌های منتشرشده، آرشیوشده یا منقضی‌شده قابل تمدید هستند." };
  }
  const now = new Date();
  if (input.until && input.until.getTime() <= now.getTime()) {
    return { ok: false, status: 400, error: "تاریخ انقضای جدید باید در آینده باشد." };
  }
  if (input.days !== undefined && (!Number.isSafeInteger(input.days) || input.days < 1 || input.days > RENEWAL_MAX_DAYS)) {
    return { ok: false, status: 400, error: `مدت تمدید باید بین ۱ تا ${RENEWAL_MAX_DAYS.toLocaleString("fa-IR")} روز باشد.` };
  }
  if (input.days === undefined && !input.until) {
    return { ok: false, status: 400, error: "مدت تمدید یا تاریخ انقضای جدید را مشخص کنید." };
  }

  const newExpiresAt = computeNewExpiry(property.expiresAt, input, now);
  const restored = property.status === "archived" || property.status === "expired";
  const [updated] = await db.update(properties).set({
    expiresAt: newExpiresAt,
    ...(restored ? { status: "published", publishedAt: property.publishedAt ?? now } : {}),
  }).where(eq(properties.id, property.id)).returning();

  await db.insert(propertyRenewals).values({
    propertyId: property.id,
    adminId,
    previousExpiresAt: property.expiresAt,
    newExpiresAt,
    days: input.days ?? null,
    reason: input.reason?.trim().slice(0, 1000) || null,
  });

  if (property.userId) {
    await notify({
      userId: property.userId, kind: "listing",
      title: restored ? "آگهی شما دوباره منتشر شد" : "آگهی شما تمدید شد",
      body: `مهلت آگهی «${property.title}» تا ${newExpiresAt.toLocaleDateString("fa-IR")} تمدید شد.`,
      url: `/dashboard/listings/${property.id}`, icon: "Calendar1",
    }).catch(() => null);
  }
  return { ok: true, property: updated, previousExpiresAt: property.expiresAt, restored };
}

/** Renew many listings at once (each gets its own audit row). */
export async function renewPropertiesBulk(
  ids: number[],
  input: RenewalInput,
  adminId: number | null,
): Promise<{ renewed: number; failed: number; details: { id: number; ok: boolean; error?: string }[] }> {
  const rows = await db.select().from(properties).where(inArray(properties.id, ids));
  const byId = new Map(rows.map((r) => [r.id, r]));
  const details: { id: number; ok: boolean; error?: string }[] = [];
  let renewed = 0;
  for (const id of ids) {
    const property = byId.get(id);
    if (!property) { details.push({ id, ok: false, error: "آگهی پیدا نشد." }); continue; }
    const result = await renewPropertyExpiry(property, input, adminId);
    if (result.ok) renewed++;
    else details.push({ id, ok: false, error: result.error });
  }
  return { renewed, failed: ids.length - renewed, details };
}

export async function listPropertyRenewals(propertyId: number) {
  return db.select().from(propertyRenewals)
    .where(eq(propertyRenewals.propertyId, propertyId))
    .orderBy(propertyRenewals.createdAt);
}

/** Expiry bucket used by the admin list: active | soon (≤7d) | expired | none. */
export function expiryBucket(expiresAt: Date | null, now = new Date()): "none" | "active" | "soon" | "expired" {
  if (!expiresAt) return "none";
  if (expiresAt.getTime() <= now.getTime()) return "expired";
  if (expiresAt.getTime() - now.getTime() <= 7 * 86_400_000) return "soon";
  return "active";
}
