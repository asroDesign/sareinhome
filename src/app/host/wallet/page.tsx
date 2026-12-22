import type { Metadata } from "next";
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { financeAccounts, financeEntries, financeLines, hostPayoutRequests, hostProfiles, walletTx } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { formatPrice as basePrice, toFa } from "@/lib/format";
import { formatJalali } from "@/lib/jalali";
import HostPayoutRequestForm from "./HostPayoutRequestForm";
import PayoutRequestCancelButton from "./PayoutRequestCancelButton";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "مالی و حسابداری میزبان", robots: { index: false } };
const formatPrice = (amount: number) => amount === 0 ? "۰ تومان" : basePrice(amount);

export default async function HostWalletPage() {
  const user = (await getSessionUser())!;
  const [requests, transactions, entries, [hostProfile]] = await Promise.all([
    db.select().from(hostPayoutRequests).where(eq(hostPayoutRequests.hostId, user.id)).orderBy(desc(hostPayoutRequests.requestedAt)).limit(20),
    db.select().from(walletTx).where(eq(walletTx.userId, user.id)).orderBy(desc(walletTx.createdAt)).limit(30),
    db.select({ line: financeLines, entry: financeEntries, code: financeAccounts.code, name: financeAccounts.name })
      .from(financeLines).innerJoin(financeEntries, eq(financeLines.entryId, financeEntries.id))
      .innerJoin(financeAccounts, eq(financeLines.accountId, financeAccounts.id))
      .where(and(eq(financeLines.counterpartyUserId, user.id), eq(financeEntries.status, "posted")))
      .orderBy(desc(financeEntries.createdAt)).limit(40),
    db.select().from(hostProfiles).where(eq(hostProfiles.hostId, user.id)).limit(1),
  ]);
  const [balanceResult, walletSummary] = await Promise.all([
    db.execute<{ code: string; amount: number }>(sql`select a.code, coalesce(sum(l.credit - l.debit), 0)::bigint as amount
      from finance_accounts a left join finance_lines l on l.account_id = a.id and l.counterparty_user_id = ${user.id}
      where a.code in ('2101','2102','2103') group by a.code`),
    db.execute<{ bookingEarnings: number; paidOut: number }>(sql`select
      coalesce(sum(case when kind='booking' then amount else 0 end),0)::bigint as "bookingEarnings",
      coalesce(sum(case when kind='withdraw' then amount else 0 end),0)::bigint as "paidOut"
      from wallet_transactions where user_id=${user.id}`),
  ]);
  const balances = new Map(balanceResult.rows.map((row) => [row.code, Number(row.amount)]));
  const held = balances.get("2101") ?? 0;
  const available = Math.max(0, balances.get("2102") ?? 0);
  const locked = balances.get("2103") ?? 0;
  const paidOut = Number(walletSummary.rows[0]?.paidOut ?? 0);
  const bookingEarnings = Number(walletSummary.rows[0]?.bookingEarnings ?? 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-base-content">مالی و حسابداری میزبان</h1>
        <p className="mt-1 text-sm text-base-content/60">مانده‌های دفتر مالی دوبل، درآمد رزرو و پیگیری تسویه‌ها</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <FinanceStat label="در انتظار پذیرش مهمان" value={held} tone="amber" />
        <FinanceStat label="قابل تسویه" value={available} tone="emerald" />
        <FinanceStat label="درخواست تسویه قفل‌شده" value={locked} tone="indigo" />
        <FinanceStat label="پرداخت‌شده به میزبان" value={paidOut} tone="slate" />
      </div>

      <div className="grid gap-5 xl:grid-cols-[360px_1fr]">
        <div className="space-y-4">
          <HostPayoutRequestForm available={available} iban={hostProfile?.iban ?? null} accountHolder={hostProfile?.accountHolder ?? null} payoutLimit={hostProfile?.payoutLimit ?? null} />
          <section className="rounded-2xl border border-base-300 bg-base-100 p-5">
            <h2 className="mb-3 font-bold text-base-content">درخواست‌های تسویه</h2>
            {requests.length ? <div className="space-y-2">
              {requests.map((r) => <div key={r.id} className="rounded-xl border border-base-300 p-3">
                <div className="flex items-center justify-between gap-2">
                  <b className="font-num">{formatPrice(r.amount)}</b>
                  <Status status={r.status} />
                </div>
                <div className="mt-1 text-[11px] text-base-content/60">{formatJalali(r.requestedAt)} · شبا <span dir="ltr">{maskIban(r.iban)}</span></div>
                {r.adminNote ? <p className="mt-1 text-xs text-base-content/70">پاسخ مالی: {r.adminNote}</p> : null}
                {r.trackingCode ? <p className="mt-1 text-xs text-base-content/70">کد پیگیری: {r.trackingCode}</p> : null}
                {r.status === "pending" ? <PayoutRequestCancelButton id={r.id} /> : null}
              </div>)}
            </div> : <p className="text-sm text-base-content/50">درخواستی ثبت نشده است.</p>}
          </section>
        </div>

        <div className="space-y-5">
          <section className="rounded-2xl border border-base-300 bg-base-100 p-5">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
              <div><h2 className="font-bold text-base-content">صورت‌حساب دفتر مالی</h2><p className="mt-1 text-xs text-base-content/60">ثبت‌های رزرو، آزادسازی وجه و درخواست‌های تسویه</p></div>
              <div className="text-xs text-base-content/60">درآمد آزادشده رزروها: <b className="text-success">{formatPrice(bookingEarnings)}</b></div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-right text-xs">
                <thead className="bg-base-200/60 text-base-content/60"><tr><th className="p-3">تاریخ</th><th className="p-3">سند</th><th className="p-3">شرح</th><th className="p-3">حساب</th><th className="p-3">بدهکار</th><th className="p-3">بستانکار</th></tr></thead>
                <tbody className="divide-y divide-base-200">
                  {entries.map(({ line, entry, code, name }) => <tr key={line.id}>
                    <td className="p-3 whitespace-nowrap">{formatJalali(entry.createdAt)}</td><td className="p-3 font-num">{toFa(entry.number)}</td>
                    <td className="p-3">{entry.description}</td><td className="p-3">{code} · {name}</td>
                    <td className="p-3 font-num">{line.debit ? formatPrice(line.debit) : "—"}</td><td className="p-3 font-num">{line.credit ? formatPrice(line.credit) : "—"}</td>
                  </tr>)}
                  {!entries.length ? <tr><td colSpan={6} className="p-8 text-center text-base-content/50">سند مالی ثبت نشده است.</td></tr> : null}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-2xl border border-base-300 bg-base-100 p-5">
            <h2 className="mb-3 font-bold text-base-content">تراکنش‌های کیف پول قدیمی</h2>
            <div className="divide-y divide-base-200">
              {transactions.slice(0, 10).map((t) => <div key={t.id} className="flex items-center justify-between gap-3 py-2 text-xs">
                <div><b>{walletLabel(t.kind)}</b><div className="mt-0.5 text-base-content/50">{formatJalali(t.createdAt)} · {t.description}</div></div>
                <b className={`whitespace-nowrap font-num ${t.kind === "withdraw" ? "text-error" : "text-success"}`}>{t.kind === "withdraw" ? "−" : "+"}{formatPrice(t.amount)}</b>
              </div>)}
              {!transactions.length ? <p className="py-6 text-center text-xs text-base-content/50">تراکنشی ثبت نشده است.</p> : null}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function FinanceStat({ label, value, tone }: { label: string; value: number; tone: "amber" | "emerald" | "indigo" | "slate" }) {
  const colors = { amber: "border-warning/30 bg-warning/10 text-warning", emerald: "border-success/30 bg-success/10 text-success", indigo: "border-info/30 bg-info/10 text-info", slate: "border-base-300 bg-base-100 text-base-content" };
  return <div className={`rounded-2xl border p-4 ${colors[tone]}`}><div className="text-xs opacity-75">{label}</div><div className="mt-2 text-lg font-extrabold font-num">{formatPrice(value)}</div></div>;
}

function Status({ status }: { status: string }) {
  const values: Record<string, [string, string]> = {
    pending: ["در انتظار بررسی", "bg-warning/10 text-warning"], paid: ["پرداخت‌شده", "bg-success/10 text-success"],
    rejected: ["رد شده", "bg-error/10 text-error"], cancelled: ["لغو شده", "bg-base-200 text-base-content/70"],
  };
  const [label, color] = values[status] ?? [status, "bg-base-200 text-base-content/70"];
  return <span className={`rounded-full px-2 py-1 text-[10px] font-bold ${color}`}>{label}</span>;
}

function walletLabel(kind: string) {
  const values: Record<string, string> = { booking: "درآمد رزرو", withdraw: "برداشت", refund: "بازپرداخت", commission: "کمیسیون", deposit: "شارژ" };
  return values[kind] ?? kind;
}

function maskIban(value: string) { return `${value.slice(0, 4)}••••••••••••••••${value.slice(-4)}`; }
