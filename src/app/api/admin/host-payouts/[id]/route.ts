import { and, eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { hostPayoutRequests, users, walletTx } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { postPayoutPaid, postPayoutUnlock } from "@/lib/accounting";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false, error: "دسترسی غیرمجاز" }, { status: 403 });
  const id = Number((await params).id);
  const body = await req.json().catch(() => null) as { decision?: string; note?: string; trackingCode?: string } | null;
  if (!Number.isSafeInteger(id) || id <= 0 || !["paid", "rejected"].includes(body?.decision ?? "")) {
    return NextResponse.json({ ok: false, error: "تصمیم مالی معتبر نیست." }, { status: 400 });
  }
  const adminNote = String(body?.note ?? "").trim().slice(0, 500);
  const trackingCode = String(body?.trackingCode ?? "").trim().slice(0, 100);

  const result = await db.transaction(async (tx) => {
    const [request] = await tx.select().from(hostPayoutRequests).where(eq(hostPayoutRequests.id, id)).for("update").limit(1);
    if (!request) return { status: 404, error: "درخواست تسویه پیدا نشد." };
    if (request.status !== "pending") return { status: 409, error: "این درخواست قبلاً بررسی شده است." };
    const [host] = await tx.select().from(users).where(eq(users.id, request.hostId)).for("update").limit(1);
    if (!host) return { status: 404, error: "حساب میزبان یافت نشد." };

    if (body?.decision === "paid") {
      const [balanceRow] = await tx.execute<{ balance: number }>(sql`
        select coalesce(sum(case when kind = 'withdraw' then -amount else amount end),0)::bigint as balance
        from wallet_transactions where user_id = ${host.id}
      `).then((r) => r.rows);
      const currentBalance = Number(balanceRow?.balance ?? 0);
      if (currentBalance < request.amount) return { status: 409, error: "مانده کیف پول با مبلغ درخواست همخوانی ندارد؛ ابتدا مغایرت را بررسی کنید." };
      const newBalance = currentBalance - request.amount;
      await tx.insert(walletTx).values({
        userId: host.id, kind: "withdraw", amount: request.amount, balanceAfter: newBalance,
        description: adminNote || `پرداخت درخواست تسویه #${request.id}`, refId: `host-payout-${request.id}`,
      });
      await tx.update(users).set({ walletBalance: newBalance }).where(eq(users.id, host.id));
      await tx.update(hostPayoutRequests).set({ status: "paid", adminNote: adminNote || null, trackingCode: trackingCode || null, reviewedAt: new Date(), paidAt: new Date() }).where(and(eq(hostPayoutRequests.id, id), eq(hostPayoutRequests.status, "pending")));
      await postPayoutPaid(tx, request.id, host.id, request.amount, admin.id);
      return { status: 200 };
    }

    if (!adminNote) return { status: 400, error: "برای رد درخواست، دلیل را وارد کنید." };
    await tx.update(hostPayoutRequests).set({ status: "rejected", adminNote, reviewedAt: new Date() }).where(and(eq(hostPayoutRequests.id, id), eq(hostPayoutRequests.status, "pending")));
    await postPayoutUnlock(tx, request.id, host.id, request.amount, admin.id);
    return { status: 200 };
  });
  if ("error" in result) return NextResponse.json({ ok: false, error: result.error }, { status: result.status });
  return NextResponse.json({ ok: true });
}
