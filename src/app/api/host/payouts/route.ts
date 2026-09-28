import { NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { hostPayoutRequests, hostProfiles, users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { postPayoutRequest } from "@/lib/accounting";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const host = await getSessionUser();
  if (!host || !["host", "admin"].includes(host.role)) return NextResponse.json({ ok: false, error: "دسترسی غیرمجاز" }, { status: 403 });
  const body = await req.json().catch(() => null) as { amount?: number; note?: string } | null;
  const amount = Number(body?.amount);
  const note = String(body?.note ?? "").trim().slice(0, 500);
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    return NextResponse.json({ ok: false, error: "مبلغ درخواست معتبر نیست." }, { status: 400 });
  }

  const result = await db.transaction(async (tx) => {
    const [lockedUser] = await tx.select({ id: users.id }).from(users).where(eq(users.id, host.id)).for("update").limit(1);
    if (!lockedUser) return { status: 404, error: "حساب میزبان یافت نشد." };
    const [profile] = await tx.select().from(hostProfiles).where(eq(hostProfiles.hostId, host.id)).for("update").limit(1);
    if (!profile || profile.identityStatus !== "verified" || profile.activityBlocked || !profile.iban || !profile.bankAccount) return { status: 403, error: "برای درخواست تسویه، احراز هویت و حساب بانکی تأییدشده لازم است." };
    if (profile.payoutLimit != null && amount > profile.payoutLimit) return { status: 400, error: `حداکثر مبلغ هر درخواست ${profile.payoutLimit.toLocaleString("fa-IR")} تومان است.` };
    const [availableRow] = await tx.execute<{ amount: number }>(sql`
      select coalesce(sum(l.credit - l.debit), 0)::bigint as amount
      from finance_lines l inner join finance_accounts a on a.id = l.account_id
      where a.code = '2102' and l.counterparty_user_id = ${host.id}
    `).then((r) => r.rows);
    const available = Number(availableRow?.amount ?? 0);
    if (amount > available) return { status: 409, error: "موجودی قابل تسویه کافی نیست." };

    const [request] = await tx.insert(hostPayoutRequests).values({ hostId: host.id, amount, iban: profile.iban, hostNote: note || null }).returning();
    await postPayoutRequest(tx, request.id, host.id, amount, host.id);
    return { status: 201, requestId: request.id, available: available - amount };
  });
  if ("error" in result) return NextResponse.json({ ok: false, error: result.error }, { status: result.status });
  return NextResponse.json({ ok: true, requestId: result.requestId, available: result.available }, { status: result.status });
}
