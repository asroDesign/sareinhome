import { and, eq, ne } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { hostDocuments, hostProfiles } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { notify } from "@/lib/notifications";

export const dynamic = "force-dynamic";
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser(); if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false }, { status: 403 });
  const id = Number((await params).id); const body = await req.json().catch(() => null) as { decision?: string; note?: string } | null;
  const decision = body?.decision; const note = String(body?.note ?? "").trim().slice(0, 500);
  if (!Number.isSafeInteger(id) || id <= 0 || !["approve", "reject"].includes(decision ?? "") || (decision === "reject" && !note)) return NextResponse.json({ ok: false, error: "تصمیم یا توضیح بررسی معتبر نیست." }, { status: 400 });
  const result = await db.transaction(async (tx) => {
    const [doc] = await tx.select().from(hostDocuments).where(eq(hostDocuments.id, id)).for("update").limit(1);
    if (!doc || doc.status !== "pending" || !doc.fileData) return null;
    const status = decision === "approve" ? "approved" : "rejected";
    await tx.update(hostDocuments).set({ status, reviewNote: note || null, reviewedAt: new Date(), reviewedBy: admin.id }).where(eq(hostDocuments.id, id));
    const [profile] = await tx.select().from(hostProfiles).where(eq(hostProfiles.hostId, doc.hostId)).for("update").limit(1);
    if (profile?.activityBlocked && profile.blockReason?.startsWith("مدرک")) {
      const remaining = await tx.select({ id: hostDocuments.id }).from(hostDocuments).where(and(eq(hostDocuments.hostId, doc.hostId), eq(hostDocuments.blocksActivity, true), ne(hostDocuments.id, id), ne(hostDocuments.status, "approved"))).limit(1);
      if (!remaining.length && decision === "approve") await tx.update(hostProfiles).set({ activityBlocked: false, blockReason: null, updatedAt: new Date() }).where(eq(hostProfiles.hostId, doc.hostId));
    }
    return { doc, status };
  });
  if (!result) return NextResponse.json({ ok: false, error: "مدرک در انتظار بررسی یا دارای فایل نیست." }, { status: 409 });
  await notify({ userId: result.doc.hostId, kind: "account", title: result.status === "approved" ? "مدرک میزبان تأیید شد" : "مدرک نیاز به اصلاح دارد", body: result.status === "approved" ? `مدرک «${result.doc.title}» تأیید شد.` : `مدرک «${result.doc.title}» رد شد: ${note}`, url: "/host/verification", icon: result.status === "approved" ? "✅" : "📄" });
  return NextResponse.json({ ok: true });
}
