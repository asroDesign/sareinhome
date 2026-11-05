import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { hostDocuments, hostProfiles } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { notify } from "@/lib/notifications";

export const dynamic = "force-dynamic";
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser(); if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false }, { status: 403 });
  const hostId = Number((await params).id); const body = await req.json().catch(() => null) as { title?: string; note?: string; blocksActivity?: boolean } | null;
  const title = String(body?.title ?? "").trim().slice(0, 160); const note = String(body?.note ?? "").trim().slice(0, 500);
  if (!Number.isSafeInteger(hostId) || hostId <= 0 || title.length < 2) return NextResponse.json({ ok: false, error: "عنوان مدرک معتبر وارد کنید." }, { status: 400 });
  const doc = await db.transaction(async (tx) => {
    const [row] = await tx.insert(hostDocuments).values({ hostId, type: "other", title, status: "requested", required: true, blocksActivity: body?.blocksActivity === true, requestNote: note || null }).returning();
    if (body?.blocksActivity) {
      await tx.insert(hostProfiles).values({ hostId, identityStatus: "needs_info", activityBlocked: true, blockReason: `مدرک درخواستی: ${title}`, updatedAt: new Date() }).onConflictDoUpdate({ target: hostProfiles.hostId, set: { identityStatus: "needs_info", activityBlocked: true, blockReason: `مدرک درخواستی: ${title}`, updatedAt: new Date() } });
    }
    return row;
  });
  await notify({ userId: hostId, kind: "account", title: "درخواست مدرک جدید", body: `مدیر مدرک «${title}» را درخواست کرده است.`, url: "/host/verification", icon: "/icon-192.png" });
  return NextResponse.json({ ok: true, id: doc.id }, { status: 201 });
}
