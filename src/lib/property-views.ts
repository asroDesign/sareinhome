import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { properties, propertyViews } from "@/db/schema";

/**
 * Counts one view per visitor per listing. Signed-in users are identified by
 * their account; guests by a salted hash of IP and browser, so the raw IP is
 * never stored. A repeat visit (reload, navigation) changes nothing.
 */
export async function recordPropertyView(propertyId: number, viewerKey: string): Promise<void> {
  const inserted = await db
    .insert(propertyViews)
    .values({ propertyId, viewerKey })
    .onConflictDoNothing()
    .returning({ propertyId: propertyViews.propertyId });
  if (inserted.length > 0) {
    await db.update(properties).set({ views: sql`${properties.views} + 1` }).where(sql`${properties.id} = ${propertyId}`);
  }
}

/** Read request headers before scheduling the count; headers() is not allowed inside after(). */
export async function visitorKey(userId: number | null): Promise<string> {
  if (userId) return `u:${userId}`;
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0]?.trim() || h.get("x-real-ip")?.trim() || "unknown";
  const ua = h.get("user-agent") ?? "";
  const digest = createHash("sha256").update(`amlak-views|${ip}|${ua}`).digest("hex");
  return `ip:${digest.slice(0, 40)}`;
}
