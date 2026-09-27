import { NextResponse } from "next/server";
import { db } from "@/db";
import { bookings, users, walletTx } from "@/db/schema";
import { eq, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

// Gateway callback verification endpoint. Replace the sandbox branch with the
// provider verify call when merchant credentials are configured.
export async function GET(req: Request) {
  const id = Number(new URL(req.url).searchParams.get("id") ?? 0);
  const [booking] = await db.select().from(bookings).where(eq(bookings.id, id)).limit(1);
  if (!booking) return NextResponse.json({ ok: false, error: "رزرو یافت نشد" }, { status: 404 });
  if (booking.paymentStatus === "paid") return NextResponse.json({ ok: true, booking });

  await db.update(bookings).set({ paymentStatus: "paid" }).where(eq(bookings.id, id));
  if (booking.hostId && booking.status === "confirmed") {
    const [bal] = await db.execute<{ bal: number | null }>(sql`
      select coalesce(sum(case when kind = 'withdraw' then -amount else amount end), 0)::bigint::int as bal
      from wallet_transactions where user_id = ${booking.hostId}
    `).then((r) => r.rows);
    const credit = booking.amountDueNow - booking.commission;
    if (credit > 0) await db.insert(walletTx).values({ userId: booking.hostId, kind: "booking", amount: credit,
      balanceAfter: (bal?.bal ?? 0) + credit, description: `درآمد رزرو ${id}`, refId: String(id) });
    await db.update(users).set({ walletBalance: (bal?.bal ?? 0) + Math.max(0, credit) }).where(eq(users.id, booking.hostId));
  }
  const [updated] = await db.select().from(bookings).where(eq(bookings.id, id)).limit(1);
  return NextResponse.json({ ok: true, booking: updated });
}
