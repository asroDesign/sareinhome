import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { crmActivities, crmContacts } from "@/db/schema";

/** A contact belongs only to the agent who created it. */
export async function ownContact(contactId: number, ownerId: number) {
  const [row] = await db.select().from(crmContacts).where(and(eq(crmContacts.id, contactId), eq(crmContacts.ownerId, ownerId))).limit(1);
  return row ?? null;
}

export async function ownActivity(activityId: number, ownerId: number) {
  const [row] = await db.select().from(crmActivities).where(and(eq(crmActivities.id, activityId), eq(crmActivities.ownerId, ownerId))).limit(1);
  return row ?? null;
}
