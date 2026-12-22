import { db } from "@/db";
import { users, walletTx } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { formatPrice, toFa } from "@/lib/format";
import { Card, EmptyState, PageHeader, TD, TH, Table } from "../_ui";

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
        <Stat label="مجموع شارژ" value={formatPrice(totals?.deposit ?? 0)} color="from-success to-secondary" />
        <Stat label="مجموع تسویه" value={formatPrice(totals?.withdraw ?? 0)} color="from-error to-warning" />
        <Stat label="درآمد رزرو" value={formatPrice(totals?.booking ?? 0)} color="from-warning to-accent" />
        <Stat label="مجموع موجودی کاربران" value={formatPrice(totals?.totalBalance ?? 0)} color="from-info to-primary" />
      </div>

      {txs.length === 0 ? <EmptyState title="هنوز تراکنشی ثبت نشده" icon="Wallet2" /> : (
        <Card>
          <Table
            head={<tr><TH>#</TH><TH>کاربر</TH><TH>نوع</TH><TH>مبلغ</TH><TH>موجودی پس از تراکنش</TH><TH>توضیح</TH></tr>}
          >
            {txs.map(({ t, userName, userPhone }) => (
              <tr key={t.id}>
                <TD className="font-num">{toFa(t.id)}</TD>
                <TD>
                  <div className="font-bold text-base-content">{userName ?? "—"}</div>
                  <div className="text-[10px] text-base-content/60 font-num">{userPhone}</div>
                </TD>
                <TD>{kindLabel(t.kind)}</TD>
                <TD className={`font-bold font-num ${t.kind === "withdraw" ? "text-error" : "text-success"}`}>
                  {t.kind === "withdraw" ? "-" : "+"}{formatPrice(t.amount)}
                </TD>
                <TD className="font-num text-base-content/70">{formatPrice(t.balanceAfter)}</TD>
                <TD className="text-[11px] text-base-content/60">{t.description}</TD>
              </tr>
            ))}
          </Table>
        </Card>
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

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className={`rounded-2xl bg-gradient-to-br ${color} p-4 text-white`}>
      <div className="text-xs opacity-80">{label}</div>
      <div className="mt-2 text-lg font-extrabold font-num">{value}</div>
    </div>
  );
}
