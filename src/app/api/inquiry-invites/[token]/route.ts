import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { inquiries, inquiryInvites, users } from "@/db/schema";
import { isInquiryAccepting, rejectInvite, submitHostOffer } from "@/lib/inquiry";

export const dynamic = "force-dynamic";

/**
 * Public short-link endpoint for hosts (no login required).
 * A host with several listings may submit one offer per property; the invite
 * stays open until the host rejects it or the 20-minute window expires.
 */
export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [invite] = await db.select().from(inquiryInvites).where(eq(inquiryInvites.token, token)).limit(1);
  if (!invite) return NextResponse.json({ ok: false, error: "لینک نامعتبر است." }, { status: 404 });

  const data = (await req.json().catch(() => null)) as {
    action?: string; propertyId?: number; offerPrice?: number; message?: string; validMinutes?: number;
  } | null;
  if (!data || (data.action !== "accept" && data.action !== "reject")) {
    return NextResponse.json({ ok: false, error: "عملیات نامعتبر است." }, { status: 400 });
  }
  if (invite.status === "rejected" || invite.status === "expired") {
    return NextResponse.json({ ok: false, error: "این درخواست قبلاً پاسخ داده شده است." }, { status: 409 });
  }
  const [inq] = await db.select().from(inquiries).where(eq(inquiries.id, invite.inquiryId)).limit(1);
  if (!inq || !isInquiryAccepting(inq)) {
    await db.update(inquiryInvites).set({ status: "expired" }).where(eq(inquiryInvites.id, invite.id));
    return NextResponse.json({ ok: false, error: "مهلت ۲۰ دقیقه‌ای پاسخ به این استعلام پایان یافته است." }, { status: 410 });
  }

  if (data.action === "reject") {
    // Rejecting is only possible before the host has offered for any property.
    if (invite.status !== "pending") {
      return NextResponse.json({ ok: false, error: "شما برای این استعلام پیشنهاد ثبت کرده‌اید و دیگر نمی‌توانید آن را رد کنید." }, { status: 409 });
    }
    const result = await rejectInvite(invite.id);
    if (!result.ok) return NextResponse.json({ ok: false, error: result.error }, { status: result.status });
    return NextResponse.json({ ok: true, action: "rejected" });
  }

  if (typeof data.propertyId !== "number" || !Number.isSafeInteger(data.propertyId) ||
    typeof data.offerPrice !== "number" || !Number.isSafeInteger(data.offerPrice) || data.offerPrice <= 0) {
    return NextResponse.json({ ok: false, error: "اقامتگاه و مبلغ پیشنهاد را انتخاب کنید." }, { status: 400 });
  }
  const [host] = await db.select().from(users).where(eq(users.id, invite.hostId)).limit(1);
  if (!host) return NextResponse.json({ ok: false, error: "میزبان پیدا نشد." }, { status: 404 });

  const result = await submitHostOffer({
    inquiryId: inq.id,
    propertyId: data.propertyId,
    host: { id: host.id, name: host.name, phone: host.phone, role: host.role, avatarUrl: host.avatarUrl, walletBalance: Number(host.walletBalance ?? 0), isVerified: true },
    offerPrice: data.offerPrice,
    message: data.message,
    validMinutes: data.validMinutes,
    inviteId: invite.id,
  });
  if (!result.ok) return NextResponse.json({ ok: false, error: result.error }, { status: result.status });
  return NextResponse.json({ ok: true, action: "accepted", response: result.response });
}
