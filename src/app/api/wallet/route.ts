import { NextResponse } from "next/server";
import { db } from "@/db";
import { users, walletTx } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { sendTemplateSms } from "@/lib/sms";
import { notify } from "@/lib/notifications";

export const dynamic = "force-dynamic";

// GET ?userId=n → balance + last 20 transactions
export async function GET(req: Request) {
  const url = new URL(req.url);
  const userId = Number(url.searchParams.get("userId") ?? 0);
  if (!userId) return NextResponse.json({ ok: false, error: "userId لازم است" }, { status: 400 });

  const [balRow] = await db.execute<{ bal: number | null }>(sql`
    select coalesce(sum(case when kind = 'withdraw' then -amount else amount end), 0)::bigint::int as bal
    from wallet_transactions
    where user_id = ${userId}
  `).then((r) => r.rows);

  const tx = await db.select().from(walletTx).where(eq(walletTx.userId, userId)).orderBy(desc(walletTx.createdAt)).limit(20);
  return NextResponse.json({ ok: true, balance: balRow?.bal ?? 0, transactions: tx });
}

// POST { userId, kind, amount, description }
export async function POST(req: Request) {
  const data = (await req.json().catch(() => null)) as {
    userId?: number;
    kind?: "deposit" | "withdraw";
    amount?: number;
    description?: string;
  } | null;

  if (!data?.userId || !data.kind || !data.amount || data.amount <= 0) {
    return NextResponse.json({ ok: false, error: "اطلاعات ناقص" }, { status: 400 });
  }

  const [balRow] = await db.execute<{ bal: number | null }>(sql`
    select coalesce(sum(case when kind = 'withdraw' then -amount else amount end), 0)::bigint::int as bal
    from wallet_transactions
    where user_id = ${data.userId}
  `).then((r) => r.rows);

  const currentBalance = balRow?.bal ?? 0;
  const delta = data.kind === "withdraw" ? -data.amount : data.amount;
  const newBalance = currentBalance + delta;
  if (newBalance < 0) {
    return NextResponse.json({ ok: false, error: "موجودی کافی نیست" }, { status: 400 });
  }

  const [row] = await db
    .insert(walletTx)
    .values({
      userId: data.userId,
      kind: data.kind,
      amount: data.amount,
      balanceAfter: newBalance,
      description: data.description ?? (data.kind === "deposit" ? "شارژ کیف پول" : "برداشت از کیف پول"),
    })
    .returning();

  // Sync user.walletBalance for quick reads
  await db.update(users).set({ walletBalance: newBalance }).where(eq(users.id, data.userId));

  // Notify user on payout (withdraw)
  if (data.kind === "withdraw") {
    const [user] = await db.select().from(users).where(eq(users.id, data.userId)).limit(1);
    if (user) {
      await sendTemplateSms("payout_processed", user.phone, {
        hostName: user.name,
        amount: data.amount.toLocaleString("en-US"),
        balance: newBalance.toLocaleString("en-US"),
      });
      await notify({
        userId: user.id, kind: "payout",
        title: "💸 تسویه حساب انجام شد",
        body: `${data.amount.toLocaleString("en-US")} تومان به حساب شما واریز شد.`,
        url: "/host/wallet", icon: "💰",
      });
    }
  }

  return NextResponse.json({ ok: true, transaction: row, balance: newBalance });
}
