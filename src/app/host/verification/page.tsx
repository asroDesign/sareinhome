import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { hostDocuments, hostProfiles } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import HostVerificationForm from "./HostVerificationForm";

export const dynamic = "force-dynamic";

export default async function HostVerificationPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/host/verification");
  if (user.role !== "host" && user.role !== "admin") redirect("/host/request");
  const [[profile], docs] = await Promise.all([
    db.select().from(hostProfiles).where(eq(hostProfiles.hostId, user.id)).limit(1),
    db.select().from(hostDocuments).where(eq(hostDocuments.hostId, user.id)).orderBy(hostDocuments.createdAt),
  ]);
  return <HostVerificationForm profile={profile ?? null} documents={docs.map(({ fileData, ...doc }) => doc)} />;
}
