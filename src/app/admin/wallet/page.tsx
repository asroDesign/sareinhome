import { db } from "@/db";
import { users, walletTx } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { formatMoney, toFa } from "@/lib/format";
import { Card, EmptyState, PageHeader, StatCard, TD, TH, Table } from "../_ui";

export const dynamic = "force-dynamic";

export default async function WalletAdminPage() {
  const txs = await db
    .select({ t: walletTx, userName: users.name, userPhone: users.phone })
    .from(walletTx)
    .leftJoin(users, eq(walletTx.userId, users.id))
    .orderBy(desc(walletTx.createdAt))
    .limit(100);

  const [totals] = await db.execute<{ deposit: number; withdraw: number; booking: number; totalBalance: number }>(sql`
    select
      coalesce(sum(case when kind = 'deposit' then amount else 0 end)::bigint::int, 0) as deposit,
      coalesce(sum(case when kind = 'withdraw' then amount else 0 end)::bigint::int, 0) as withdraw,
      coalesce(sum(case when kind = 'booking' then amount else 0 end)::bigint::int, 0) as booking,
      coalesce((select sum(wallet_balance)::bigint::int from users), 0) as "totalBalance"
    from wallet_transactions
  `).then((r) => r.rows);

  return (
    <div className="space-y-6">
      <PageHeader title="کیف پول و تسویه" icon="Wallet2" subtitle="تراکنش‌های همه کاربران و میزبانان" />

      <div className="grid gap-3 md:grid-cols-4">
        <StatCard label="مجموع شارژ" value={formatMoney(totals?.deposit ?? 0)} icon="Wallet2" tone="success" />
        <StatCard label="مجموع تسویه" value={formatMoney(totals?.withdraw ?? 0)} icon="Send2" />
        <StatCard label="درآمد رزرو" value={formatMoney(totals?.booking ?? 0)} icon="Calendar1" tone="primary" />
        <StatCard label="مجموع موجودی کاربران" value={formatMoney(totals?.totalBalance ?? 0)} icon="People" />
      </div>

      {txs.length === 0 ? <EmptyState title="هنوز تراکنشی ثبت نشده" icon="Wallet2" /> : (
        <Table
            head={<tr><TH>#</TH><TH>کاربر</TH><TH>نوع</TH><TH>مبلغ</TH><TH>موجودی پس از تراکنش</TH><TH>توضیح</TH></tr>}
          >
            {txs.map(({ t, userName, userPhone }) => (
              <tr key={t.id}>
                <TD className="font-num">{toFa(t.id)}</TD>
                <TD>
                  <div className="font-medium text-base-content">{userName ?? "—"}</div>
                  <div className="text-2xs text-base-content/60 font-num">{userPhone}</div>
                </TD>
                <TD>{kindLabel(t.kind)}</TD>
                <TD className={`font-medium font-num ${t.kind === "withdraw" ? "text-error" : "text-primary"}`}>
                  {t.kind === "withdraw" ? "-" : "+"}{formatMoney(t.amount)}
                </TD>
                <TD className="font-num text-base-content/70">{formatMoney(t.balanceAfter)}</TD>
                <TD className="text-xs text-base-content/60">{t.description}</TD>
              </tr>
            ))}
          </Table>
      )}
    </div>
  );
}

function kindLabel(k: string) {
  const map: Record<string, string> = {
    deposit: "شارژ", withdraw: "تسویه", booking: "درآمد رزرو",
    commission: "کمیسیون", refund: "بازگشت",
  };
  return map[k] ?? k;
}

