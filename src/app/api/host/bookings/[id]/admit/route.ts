import { and, eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { bookings, properties, users, walletTx } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { postHostRelease } from "@/lib/accounting";

export const dynamic = "force-dynamic";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const host = await getSessionUser();
  if (!host) return NextResponse.json({ ok: false, error: "ورود لازم است." }, { status: 401 });
  const id = Number((await params).id);
  const body = await req.json().catch(() => null) as { reservationCode?: string } | null;
  const code = String(body?.reservationCode ?? "").trim().toUpperCase();
  if (!Number.isSafeInteger(id) || id < 1 || !/^[A-F0-9]{20}$/.test(code)) return NextResponse.json({ ok: false, error: "کد پذیرش معتبر نیست." }, { status: 400 });

  const result = await db.transaction(async (tx) => {
    const [row] = await tx.select({ booking: bookings, ownerId: properties.userId }).from(bookings)
      .innerJoin(properties, eq(bookings.propertyId, properties.id)).where(eq(bookings.id, id)).for("update").limit(1);
    if (!row || (host.role !== "admin" && (row.ownerId !== host.id || row.booking.hostId !== host.id))) return { status: 404, error: "رزرو در دسترس شما نیست." };
    const b = row.booking;
    if (b.reservationCode !== code) return { status: 400, error: "کد پذیرش با این رزرو مطابقت ندارد." };
    if (b.status !== "confirmed" || b.paymentStatus !== "paid") return { status: 409, error: "فقط رزرو تأییدشده و پرداخت‌شده قابل پذیرش است." };
    if (b.checkedInAt || b.fundsReleasedAt) return { status: 409, error: "پذیرش این رزرو قبلاً ثبت شده است." };
    const todayTehran = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    // Booking timestamps represent date-only values stored at UTC midnight.
    const checkIn = b.checkIn.toISOString().slice(0, 10);
    const checkOut = b.checkOut.toISOString().slice(0, 10);
    if (todayTehran < checkIn || todayTehran >= checkOut) return { status: 409, error: "ثبت پذیرش فقط در تاریخ اقامت امکان‌پذیر است." };

    const ownerId = b.hostId ?? row.ownerId;
    if (!ownerId) return { status: 409, error: "حساب میزبان برای این رزرو تعیین نشده است." };
    const [owner] = await tx.select().from(users).where(eq(users.id, ownerId)).for("update").limit(1);
    if (!owner) return { status: 409, error: "حساب میزبان پیدا نشد." };
    // The guest-paid host share is held until the host verifies this one-time admission code.
    const credit = Math.max(0, b.total - b.commission - b.remainingAtProperty);
    const [balanceRow] = await tx.execute<{ bal: number | null }>(sql`
      select coalesce(sum(case when kind = 'withdraw' then -amount else amount end), 0)::bigint::int as bal
      from wallet_transactions where user_id = ${owner.id}
    `).then((r) => r.rows);
    const balance = (balanceRow?.bal ?? 0) + credit;
    if (credit > 0) {
      await tx.insert(walletTx).values({ userId: owner.id, kind: "booking", amount: credit, balanceAfter: balance, description: `تسویه رزرو پس از پذیرش مهمان #${b.id}`, refId: `booking-admit-${b.id}` });
      await tx.update(users).set({ walletBalance: balance }).where(eq(users.id, owner.id));
      await postHostRelease(tx, b.id, owner.id, credit, host.id);
    }
    await tx.update(bookings).set({ checkedInAt: new Date(), fundsReleasedAt: new Date() })
      .where(and(eq(bookings.id, b.id), eq(bookings.reservationCode, code)));
    return { status: 200, balance, credit };
  });
  if (result.status !== 200) return NextResponse.json({ ok: false, error: result.error }, { status: result.status });
  return NextResponse.json({ ok: true, credited: result.credit, balance: result.balance });
}
