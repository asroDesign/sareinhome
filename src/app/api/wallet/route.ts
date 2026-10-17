import { NextResponse } from "next/server";
import { db } from "@/db";
import { walletTx } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ ok: false, error: "ورود لازم است." }, { status: 401 });
  const requestedId = Number(new URL(req.url).searchParams.get("userId") ?? session.id);
  if (!Number.isSafeInteger(requestedId) || requestedId <= 0) return NextResponse.json({ ok: false, error: "شناسه کاربر معتبر نیست." }, { status: 400 });
  if (requestedId !== session.id && session.role !== "admin") return NextResponse.json({ ok: false, error: "دسترسی غیرمجاز" }, { status: 403 });

  const [balRow] = await db.execute<{ bal: number | null }>(sql`
    select coalesce(sum(case when kind = 'withdraw' then -amount else amount end), 0)::bigint::int as bal
    from wallet_transactions where user_id = ${requestedId}
  `).then((r) => r.rows);
  const transactions = await db.select().from(walletTx).where(eq(walletTx.userId, requestedId)).orderBy(desc(walletTx.createdAt)).limit(50);
  return NextResponse.json({ ok: true, balance: balRow?.bal ?? 0, transactions });
}

export async function POST() {
  return NextResponse.json({ ok: false, error: "ثبت مستقیم شارژ یا برداشت غیرفعال است؛ درخواست تسویه را از پنل مالی میزبان ثبت کنید." }, { status: 410 });
}
