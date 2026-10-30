import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { bookings, properties, users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { notify } from "@/lib/notifications";
import { sendTemplateSms } from "@/lib/sms";
import { hostCanOperate } from "@/lib/host-access";
import { propertyHref } from "@/lib/property-url";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const host = await getSessionUser();
  if (!host) return NextResponse.json({ ok: false, error: "ورود لازم است." }, { status: 401 });
  if (host.role !== "admin" && !(await hostCanOperate(host.id))) return NextResponse.json({ ok: false, error: "تا تأیید احراز هویت امکان مدیریت رزروهای جدید نیست." }, { status: 403 });
  const id = Number((await params).id);
  const body = await req.json().catch(() => null) as { action?: string } | null;
  if (!Number.isSafeInteger(id) || !["approve", "reject"].includes(body?.action ?? "")) {
    return NextResponse.json({ ok: false, error: "درخواست نامعتبر است." }, { status: 400 });
  }

  const [row] = await db.select({ booking: bookings, ownerId: properties.userId, title: properties.title, slug: properties.slug })
    .from(bookings).innerJoin(properties, eq(bookings.propertyId, properties.id))
    .where(eq(bookings.id, id)).limit(1);
  if (!row || (host.role !== "admin" && (row.ownerId !== host.id || row.booking.hostId !== host.id))) {
    return NextResponse.json({ ok: false, error: "رزرو در دسترس شما نیست." }, { status: 404 });
  }
  if (row.booking.status !== "pending" || row.booking.paymentStatus !== "unpaid") {
    return NextResponse.json({ ok: false, error: "این درخواست دیگر در انتظار تصمیم نیست." }, { status: 409 });
  }

  const status = body?.action === "approve" ? "confirmed" : "cancelled";
  const [updated] = await db.update(bookings).set({ status })
    .where(and(eq(bookings.id, id), eq(bookings.status, "pending"))).returning();
  if (!updated) return NextResponse.json({ ok: false, error: "وضعیت درخواست تغییر کرده است." }, { status: 409 });

  const [guest] = await db.select().from(users).where(eq(users.phone, row.booking.guestPhone)).limit(1);
  if (guest) {
    const approved = status === "confirmed";
    await notify({
      userId: guest.id,
      kind: approved ? "booking_new" : "booking_cancelled",
      title: approved ? "درخواست رزرو شما تأیید شد" : "درخواست رزرو پذیرفته نشد",
      body: approved ? `درخواست ${row.title} تأیید شد؛ اکنون می‌توانید پرداخت را انجام دهید.` : `میزبان درخواست رزرو ${row.title} را نپذیرفت.`,
      url: propertyHref(row.slug),
      icon: approved ? "✓" : "×",
    });
  }
  await sendTemplateSms(
    status === "confirmed" ? "booking_approved_for_guest" : "booking_declined_for_guest",
    row.booking.guestPhone,
    { guestName: row.booking.guestName, bookingId: row.booking.id, propertyTitle: row.title },
  ).catch(() => null);
  return NextResponse.json({ ok: true, status: updated.status });
}
