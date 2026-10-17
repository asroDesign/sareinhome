import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { hostDocuments, hostProfiles, users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser(); if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false }, { status: 403 });
  const id = Number((await params).id); const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!Number.isSafeInteger(id) || id <= 0 || !body) return NextResponse.json({ ok: false, error: "درخواست معتبر نیست." }, { status: 400 });
  const [host] = await db.select({ id: users.id }).from(users).where(and(eq(users.id, id), eq(users.role, "host"))).limit(1);
  if (!host) return NextResponse.json({ ok: false, error: "میزبان پیدا نشد." }, { status: 404 });
  const [old] = await db.select().from(hostProfiles).where(eq(hostProfiles.hostId, id)).limit(1);
  const commissionRate = "commissionRate" in body ? (body.commissionRate == null || body.commissionRate === "" ? null : Number(body.commissionRate)) : old?.commissionRate ?? null;
  const payoutLimit = "payoutLimit" in body ? (body.payoutLimit == null || body.payoutLimit === "" ? null : Number(body.payoutLimit)) : old?.payoutLimit ?? null;
  if (commissionRate != null && (!Number.isInteger(commissionRate) || commissionRate < 0 || commissionRate > 50)) return NextResponse.json({ ok: false, error: "کمیسیون باید عدد صحیح بین صفر تا ۵۰ باشد." }, { status: 400 });
  if (payoutLimit != null && (!Number.isSafeInteger(payoutLimit) || payoutLimit < 0)) return NextResponse.json({ ok: false, error: "سقف تسویه معتبر نیست." }, { status: 400 });
  const identityStatus = body.identityStatus === "verified" ? "verified" : body.identityStatus === "needs_info" ? "needs_info" : old?.identityStatus ?? "incomplete";
  if (body.identityStatus === "verified") {
    const required = old?.entityType === "legal" ? ["official_gazette", "signatory_id"] : ["national_card", "birth_certificate"];
    const docs = await db.select().from(hostDocuments).where(eq(hostDocuments.hostId, id));
    if (!old?.accountHolder || !old.bankAccount || !old.iban || required.some((type) => !docs.some((doc) => doc.type === type && doc.fileData && doc.status === "approved"))) {
      return NextResponse.json({ ok: false, error: "اطلاعات حساب و مدارک الزامی باید ثبت و تأیید شده باشند." }, { status: 409 });
    }
    if (docs.some((doc) => doc.blocksActivity && ["requested", "pending", "rejected"].includes(doc.status))) return NextResponse.json({ ok: false, error: "ابتدا همه مدارک تکمیلیِ مسدودکننده را بررسی کنید." }, { status: 409 });
  }
  const activityBlocked = typeof body.activityBlocked === "boolean" ? body.activityBlocked : body.identityStatus === "verified" ? (!!old?.blockReason && !old.blockReason.startsWith("مدرک") ? old.activityBlocked : false) : old?.activityBlocked ?? true;
  if (!activityBlocked && identityStatus !== "verified") return NextResponse.json({ ok: false, error: "تا پیش از تأیید هویت امکان فعال‌کردن پنل نیست." }, { status: 409 });
  const blockReason = activityBlocked ? String(body.blockReason ?? old?.blockReason ?? "").trim().slice(0, 500) || "محدودیت مدیریتی" : null;
  const patch = {
    commissionRate, payoutLimit, identityStatus, activityBlocked, blockReason,
    adminNote: String(body.adminNote ?? old?.adminNote ?? "").trim().slice(0, 1000) || null,
    verifiedAt: identityStatus === "verified" ? old?.verifiedAt ?? new Date() : old?.verifiedAt ?? null,
    updatedAt: new Date(),
  };
  await db.insert(hostProfiles).values({ hostId: id, ...patch }).onConflictDoUpdate({ target: hostProfiles.hostId, set: patch });
  return NextResponse.json({ ok: true });
}
