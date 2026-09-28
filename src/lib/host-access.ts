import { eq } from "drizzle-orm";
import { db } from "@/db";
import { hostProfiles } from "@/db/schema";

export async function hostCanOperate(hostId: number) {
  const [profile] = await db.select({ identityStatus: hostProfiles.identityStatus, activityBlocked: hostProfiles.activityBlocked }).from(hostProfiles).where(eq(hostProfiles.hostId, hostId)).limit(1);
  return profile?.identityStatus === "verified" && !profile.activityBlocked;
}
