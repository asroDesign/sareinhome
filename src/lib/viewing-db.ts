import { and, eq, gte, inArray, lte } from "drizzle-orm";
import { db } from "@/db";
import { propertyViewings, viewingAvailability } from "@/db/schema";
import type { AvailabilityRule } from "@/lib/viewing-slots";
import { SLOT_HORIZON_DAYS } from "@/lib/viewing-slots";

export const LIVE_VIEWING_STATUSES = ["requested", "confirmed", "reschedule_proposed"] as const;

export async function ownerRules(ownerId: number): Promise<AvailabilityRule[]> {
  const rows = await db
    .select({ weekday: viewingAvailability.weekday, startMinute: viewingAvailability.startMinute, endMinute: viewingAvailability.endMinute, slotMinutes: viewingAvailability.slotMinutes })
    .from(viewingAvailability)
    .where(eq(viewingAvailability.ownerId, ownerId));
  return rows;
}

/** Instants (ms) already held by live visits of this owner within the booking horizon. */
export async function bookedInstants(ownerId: number, now: Date): Promise<Set<number>> {
  const until = new Date(now.getTime() + SLOT_HORIZON_DAYS * 86_400_000);
  const rows = await db
    .select({ at: propertyViewings.scheduledAt, proposed: propertyViewings.proposedAt, status: propertyViewings.status })
    .from(propertyViewings)
    .where(and(eq(propertyViewings.ownerId, ownerId), inArray(propertyViewings.status, [...LIVE_VIEWING_STATUSES]), gte(propertyViewings.scheduledAt, now), lte(propertyViewings.scheduledAt, until)));
  const set = new Set<number>();
  for (const r of rows) set.add(new Date(r.at).getTime());
  return set;
}

/** Postgres unique violation on the owner-slot index. */
export function isSlotTaken(err: unknown): boolean {
  const e = err as { code?: string; cause?: { code?: string } } | null;
  return e?.code === "23505" || e?.cause?.code === "23505";
}
