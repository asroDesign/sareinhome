import { validISODate } from "@/lib/finance-validation";
import AccountingManager from "./AccountingManager";
import { JalaliDateField } from "@/components/JalaliDateField";
import Link from "next/link";
import { desc, eq, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { financeAccounts, financeEntries, financeLines, hostPayoutRequests, users, financeAudit, settings } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { formatPrice as basePrice, toFa } from "@/lib/format";
import { formatJalali } from "@/lib/jalali";
import HostPayoutActions from "./HostPayoutActions";
import { SelectInput } from "@/components/forms";

export const dynamic = "force-dynamic";
export const metadata = { title: "حسابداری مالی", robots: { index: false } };

type Search = { tab?: string; from?: string; to?: string; account?: string; page?: string };
type AccountBalance = { id: number; code: string; name: string; type: string; parentCode: string | null; debit: number; credit: number };
const tabs = [
  ["summary", "نمای کلی"], ["entry", "ثبت سند دستی"], ["accounts", "کدینگ حساب‌ها"], ["period", "بستن دوره دستی"], ["audit", "سوابق تغییرات"], ["journal", "دفتر روزنامه"], ["trial", "تراز آزمایشی"],
  ["ledger", "گردش حساب‌ها"], ["hosts", "حساب میزبانان"], ["payouts", "درخواست‌های تسویه"],
  ["profit", "سود و زیان"], ["balance", "ترازنامه"],
] as const;
const accountTypeLabel: Record<string, string> = { asset: "دارایی", liability: "بدهی", equity: "حقوق صاحبان سهام", revenue: "درآمد", expense: "هزینه" };

function validDate(value?: string) { return validISODate(value) ? value : undefined; }
function net(row: AccountBalance) { return ["asset", "expense"].includes(row.type) ? row.debit - row.credit : row.credit - row.debit; }
function formatPrice(amount: number) { return amount === 0 ? "۰ تومان" : basePrice(amount); }

export default async function AccountingPage({ searchParams }: { searchParams: Promise<Search> }) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return null;
  const sp = await searchParams;
  const tab = tabs.some(([key]) => key === sp.tab) ? sp.tab! : "summary";
  const page = Math.max(1, Math.min(100000, Math.floor(Number(sp.page)) || 1));
  const from = validDate(sp.from), to = validDate(sp.to);
  const fromSql = from ? sql`and e.document_date >= ${from}::date` : sql``;
  const toSql = to ? sql`and e.document_date <= ${to}::date` : sql``;
  const entriesFilter: SQL[] = [];
  if (from) entriesFilter.push(sql`${financeEntries.documentDate} >= ${from}`);
  if (to) entriesFilter.push(sql`${financeEntries.documentDate} <= ${to}`);

  if (sp.account) entriesFilter.push(sql`${financeAccounts.code} in (
    with recursive subtree as (
      select code from finance_accounts where code = ${sp.account}
      union select a.code from finance_accounts a join subtree p on a.parent_code = p.code
    ) select code from subtree
  )`);
  const [balanceResult, journal, payouts, hosts, allAccounts, lockRows, auditRows] = await Promise.all([
    db.execute<AccountBalance>(sql`
      select a.id, a.code, a.name, a.type, a.parent_code as "parentCode",
        coalesce(sum(l.debit),0)::bigint as debit, coalesce(sum(l.credit),0)::bigint as credit
      from finance_accounts a
      left join (finance_lines l inner join finance_entries e on e.id = l.entry_id and e.status = 'posted' ${fromSql} ${toSql}) on l.account_id = a.id
      group by a.id order by a.code
    `),
    db.select({ entry: financeEntries, line: financeLines, account: financeAccounts, partyName: users.name, partyPhone: users.phone })
      .from(financeEntries).innerJoin(financeLines, eq(financeLines.entryId, financeEntries.id))
      .innerJoin(financeAccounts, eq(financeAccounts.id, financeLines.accountId))
      .leftJoin(users, eq(users.id, financeLines.counterpartyUserId))
      .where(entriesFilter.length ? sql`${sql.join(entriesFilter, sql` and `)}` : undefined)
      .orderBy(desc(financeEntries.documentDate), desc(financeEntries.number), financeLines.id).limit(101).offset((page - 1) * 100),
    db.select({ request: hostPayoutRequests, hostName: users.name, phone: users.phone })
      .from(hostPayoutRequests).innerJoin(users, eq(hostPayoutRequests.hostId, users.id))
      .orderBy(sql`case when ${hostPayoutRequests.status} = 'pending' then 0 else 1 end`, desc(hostPayoutRequests.requestedAt)).limit(100),
    db.execute<{ id: number; name: string; phone: string; pending: number; available: number; locked: number; commission: number; payoutCount: number }>(sql`
      select u.id, u.name, u.phone,
        coalesce(sum(case when a.code='2101' then l.credit-l.debit else 0 end),0)::bigint as pending,
        coalesce(sum(case when a.code='2102' then l.credit-l.debit else 0 end),0)::bigint as available,
        coalesce(sum(case when a.code='2103' then l.credit-l.debit else 0 end),0)::bigint as locked,
        coalesce(sum(case when a.code='4101' then l.credit-l.debit else 0 end),0)::bigint as commission,
        (select count(*)::int from host_payout_requests r where r.host_id=u.id and r.status='pending') as "payoutCount"
      from users u left join finance_lines l on l.counterparty_user_id=u.id
      left join finance_accounts a on a.id=l.account_id
      where u.role in ('host','admin') group by u.id order by available desc
    `),
    db.select().from(financeAccounts).orderBy(financeAccounts.code),
    db.select().from(settings).where(eq(settings.key, "finance_manual_closed_through")).limit(1),
    tab === "audit" ? db.select({ audit: financeAudit, name: users.name }).from(financeAudit).leftJoin(users, eq(users.id, financeAudit.actorId)).orderBy(desc(financeAudit.id)).limit(100) : Promise.resolve([]),
  ]);
  const accounts = (balanceResult.rows as AccountBalance[]).map((a) => ({ ...a, debit: Number(a.debit), credit: Number(a.credit) }));
  const rolledAccounts = accounts.map(a => ({ ...a }));
  const rolledMap = new Map(rolledAccounts.map(a => [a.code, a]));
  for (const account of accounts) {
    let parent = account.parentCode;
    const seen = new Set([account.code]);
    while (parent && !seen.has(parent)) {
      seen.add(parent);
      const target = rolledMap.get(parent);
      if (!target) break;
      target.debit += account.debit; target.credit += account.credit;
      parent = target.parentCode;
    }
  }
  const account = (code: string) => accounts.find((a) => a.code === code);
  const amount = (code: string) => account(code) ? net(account(code)!) : 0;
  const leafAccounts = accounts.filter((a) => !accounts.some((child) => child.parentCode === a.code));
  const sumType = (type: string) => leafAccounts.filter((a) => a.type === type).reduce((total, a) => total + net(a), 0);
  const params = (key: string) => new URLSearchParams({ tab: key, ...(from ? { from } : {}), ...(to ? { to } : {}), ...(sp.account ? { account: sp.account } : {}) }).toString();

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-2xl font-extrabold text-base-content">حسابداری مالی</h1><p className="mt-1 text-sm text-base-content/60">دفتر دوبل متوازن، گردش وجوه رزرو، بدهی میزبان و گزارش‌های مالی</p></div>
        <div className="rounded-xl bg-neutral px-4 py-2 text-xs text-white">واحد گزارش: تومان · همه اسناد دارای شماره یکتا هستند</div>
      </header>

      <nav className="flex flex-wrap gap-1 rounded-2xl border border-base-300 bg-base-100 p-2">
        {tabs.map(([key, label]) => <Link key={key} href={`/admin/accounting?${params(key)}`} className={`rounded-xl px-3 py-2 text-xs font-bold ${tab === key ? "bg-success text-white" : "text-base-content/70 hover:bg-base-200"}`}>{label}</Link>)}
      </nav>
      <form className="flex flex-wrap items-end gap-2 rounded-2xl bg-base-200/60 p-3">
        <input type="hidden" name="tab" value={tab} />
        <label className="text-[11px] font-bold text-base-content/70">از تاریخ<JalaliDateField name="from" defaultValue={from} label="از تاریخ" /></label>
        <label className="text-[11px] font-bold text-base-content/70">تا تاریخ<JalaliDateField name="to" defaultValue={to} label="تا تاریخ" /></label>
        <label className="text-xs">حساب<SelectInput name="account" defaultValue={sp.account || ""} className="mt-1"><option value="">همه حساب‌ها</option>{allAccounts.map(a => <option key={a.id} value={a.code}>{a.code} · {a.name}</option>)}</SelectInput></label>
        <button className="rounded-lg bg-neutral px-4 py-2 text-xs font-bold text-white">اعمال بازه</button>
        {(from || to) ? <Link href={`/admin/accounting?tab=${tab}`} className="rounded-lg border border-base-300 bg-base-100 px-3 py-2 text-xs">حذف فیلتر</Link> : null}
      </form>

      {tab === "entry" || tab === "accounts" || tab === "period" ? <AccountingManager accounts={allAccounts} mode={tab} closedThrough={typeof lockRows[0]?.value === "string" ? lockRows[0].value : ""} /> : null}
      {tab === "audit" ? <section className="rounded-2xl bg-base-100 p-5"><h2 className="mb-4 font-bold">۱۰۰ تغییر اخیر حسابداری</h2>{auditRows.map(({audit,name}) => <details key={audit.id} className="border-b py-3 text-sm"><summary className="cursor-pointer">{name || "سیستم"} · {({ manual_posted: "ثبت سند دستی", manual_reversed: "برگشت سند", account_created: "تعریف حساب", account_updated: "ویرایش حساب", manual_period_changed: "تغییر دوره" } as Record<string,string>)[audit.action] || audit.action} · {formatJalali(audit.createdAt)}</summary><pre dir="ltr" className="mt-3 overflow-auto rounded-lg bg-base-200/60 p-3 text-xs">{JSON.stringify(audit.detail,null,2)}</pre></details>)}</section> : null}
      {tab === "summary" ? <>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <Kpi label="وجوه ثبت‌شده نزد سایت" amount={amount("1101")} tone="emerald" />
          <Kpi label="سهم میزبان در انتظار پذیرش" amount={amount("2101")} tone="amber" />
          <Kpi label="بدهی قابل پرداخت میزبانان" amount={amount("2102")} tone="indigo" />
          <Kpi label="مبالغ قفل‌شده برای تسویه" amount={amount("2103")} tone="cyan" />
          <Kpi label="درآمد کمیسیون رزرو" amount={amount("4101")} tone="slate" />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-2xl border border-base-300 bg-base-100 p-5"><h2 className="font-bold">وضعیت سود و زیان</h2><Row label="درآمدها" value={formatPrice(sumType("revenue"))} /><Row label="هزینه‌ها" value={formatPrice(sumType("expense"))} /><Row label="سود / زیان خالص" value={formatPrice(sumType("revenue") - sumType("expense"))} strong /></section>
          <section className="rounded-2xl border border-base-300 bg-base-100 p-5"><div className="flex items-center justify-between"><h2 className="font-bold">درخواست‌های تسویه در انتظار</h2><Link href={`/admin/accounting?tab=payouts`} className="text-xs font-bold text-success">مشاهده همه</Link></div>
            {payouts.filter((p) => p.request.status === "pending").slice(0, 5).map((p) => <div key={p.request.id} className="flex items-center justify-between gap-3 border-b border-base-300 py-3 text-xs"><div><b>{p.hostName}</b><p className="mt-1 text-base-content/60">#{toFa(p.request.id)} · {maskIban(p.request.iban)}</p></div><b>{formatPrice(p.request.amount)}</b></div>)}
            {!payouts.some((p) => p.request.status === "pending") ? <p className="py-5 text-center text-xs text-base-content/50">درخواست تسویه‌ای در انتظار نیست.</p> : null}
          </section>
        </div>
        <section className="rounded-2xl border border-base-300 bg-base-100 p-5"><div className="mb-3 flex items-center justify-between"><h2 className="font-bold">آخرین اسناد مالی</h2><Link href={`/admin/accounting?${params("journal")}`} className="text-xs font-bold text-success">دفتر روزنامه</Link></div><JournalTable rows={journal.slice(0, 12)} /></section>
      </> : null}

      {tab === "journal" || tab === "ledger" ? <section className="rounded-2xl border border-base-300 bg-base-100 p-5"><h2 className="mb-3 font-bold">دفتر روزنامه</h2><p className="mb-4 text-xs text-base-content/60">آرتیکل‌های بدهکار و بستانکار هر سند همراه با مرجع مالی</p><JournalTable rows={journal.slice(0,100)} /><div className="mt-5 flex flex-wrap items-center gap-5 text-sm">{page>1 && <Link href={`/admin/accounting?${params(tab)}&page=${page-1}`}>صفحه قبل</Link>}<span>صفحه {toFa(page)} · ۱۰۰ آرتیکل در هر صفحه</span>{journal.length>100 && <Link href={`/admin/accounting?${params(tab)}&page=${page+1}`}>صفحه بعد</Link>}<a href={`/api/admin/accounting/export?${params(tab)}`} className="font-bold text-success">دریافت CSV تمام ردیف‌های این فیلتر</a></div></section> : null}

      {tab === "trial" ? <section className="overflow-x-auto rounded-2xl border border-base-300 bg-base-100 p-5"><h2 className="mb-1 font-bold">تراز آزمایشی</h2><p className="mb-4 text-xs text-base-content/60">گردش بدهکار و بستانکار و مانده طبیعی کدینگ حساب‌ها</p>
        <table className="table table-zebra table-sm w-full min-w-[700px] text-right text-xs"><thead className="bg-base-200/60 text-base-content/60"><tr><th className="p-3">کد</th><th className="p-3">حساب</th><th className="p-3">گروه</th><th className="p-3">گردش بدهکار</th><th className="p-3">گردش بستانکار</th><th className="p-3">مانده طبیعی</th></tr></thead><tbody className="divide-y divide-base-200">{rolledAccounts.map((a) => <tr key={a.code}><td className="p-3 font-num">{a.code}</td><td className="p-3">{a.parentCode ? <span className="pl-2 text-base-content/60">└</span> : null}{a.name}</td><td className="p-3 text-base-content/60">{accountTypeLabel[a.type]}</td><td className="p-3 font-num">{formatPrice(a.debit)}</td><td className="p-3 font-num">{formatPrice(a.credit)}</td><td className="p-3 font-bold font-num">{formatPrice(net(a))}</td></tr>)}</tbody><tfoot className="bg-base-200/60 font-extrabold"><tr><td colSpan={3} className="p-3">جمع کل</td><td className="p-3">{formatPrice(accounts.reduce((s, a) => s + a.debit, 0))}</td><td className="p-3">{formatPrice(accounts.reduce((s, a) => s + a.credit, 0))}</td><td className="p-3">{formatPrice(accounts.reduce((s, a) => s + a.debit, 0) - accounts.reduce((s, a) => s + a.credit, 0))}</td></tr></tfoot></table>
      </section> : null}

      {tab === "hosts" ? <section className="overflow-x-auto rounded-2xl border border-base-300 bg-base-100 p-5"><h2 className="mb-3 font-bold">حساب تفصیلی میزبانان</h2><table className="table table-zebra table-sm w-full min-w-[760px] text-right text-xs"><thead className="bg-base-200/60 text-base-content/60"><tr><th className="p-3">میزبان</th><th className="p-3">در انتظار پذیرش</th><th className="p-3">قابل پرداخت</th><th className="p-3">قفل‌شده</th><th className="p-3">کمیسیون رزرو</th><th className="p-3">درخواست باز</th></tr></thead><tbody className="divide-y divide-base-200">{hosts.rows.map((h) => <tr key={h.id}><td className="p-3"><b>{h.name}</b><div dir="ltr" className="mt-1 text-[10px] text-base-content/50">{h.phone}</div></td><td className="p-3 font-num">{formatPrice(Number(h.pending))}</td><td className="p-3 font-bold text-success font-num">{formatPrice(Number(h.available))}</td><td className="p-3 font-num">{formatPrice(Number(h.locked))}</td><td className="p-3 font-num">{formatPrice(Number(h.commission))}</td><td className="p-3 font-num">{toFa(Number(h.payoutCount))}</td></tr>)}{!hosts.rows.length ? <tr><td colSpan={6} className="p-8 text-center text-base-content/50">میزبانی ثبت نشده است.</td></tr> : null}</tbody></table></section> : null}

      {tab === "payouts" ? <section className="overflow-x-auto rounded-2xl border border-base-300 bg-base-100 p-5"><h2 className="mb-1 font-bold">درخواست‌های تسویه میزبان</h2><p className="mb-4 text-xs text-base-content/60">با تأیید پرداخت، بدهی میزبان از حساب بانکی خارج و سند تسویه ثبت می‌شود. انتقال وجه را بیرون از سامانه انجام دهید.</p><table className="table table-zebra table-sm w-full min-w-[900px] text-right text-xs"><thead className="bg-base-200/60 text-base-content/60"><tr><th className="p-3">میزبان</th><th className="p-3">مبلغ</th><th className="p-3">شبا</th><th className="p-3">تاریخ</th><th className="p-3">وضعیت</th><th className="p-3">پیگیری / توضیح</th><th className="p-3">عملیات</th></tr></thead><tbody className="divide-y divide-base-200">{payouts.map(({ request, hostName, phone }) => <tr key={request.id}><td className="p-3"><b>{hostName}</b><div dir="ltr" className="mt-1 text-[10px] text-base-content/50">{phone}</div></td><td className="p-3 font-bold font-num">{formatPrice(request.amount)}</td><td dir="ltr" className="p-3 font-mono">{maskIban(request.iban)}</td><td className="p-3 whitespace-nowrap">{formatJalali(request.requestedAt)}</td><td className="p-3"><PayoutStatus status={request.status} /></td><td className="p-3 text-base-content/60">{request.trackingCode ?? request.adminNote ?? request.hostNote ?? "—"}</td><td className="p-3">{request.status === "pending" ? <HostPayoutActions id={request.id} /> : "—"}</td></tr>)}{!payouts.length ? <tr><td colSpan={7} className="p-8 text-center text-base-content/50">درخواستی ثبت نشده است.</td></tr> : null}</tbody></table></section> : null}

      {tab === "profit" ? <div className="grid gap-4 md:grid-cols-3"><ReportCard title="درآمدها" rows={leafAccounts.filter((a) => a.type === "revenue")} total={sumType("revenue")} /><ReportCard title="هزینه‌ها" rows={leafAccounts.filter((a) => a.type === "expense")} total={sumType("expense")} /><section className="rounded-2xl border border-success/30 bg-success/10 p-5"><h2 className="font-bold">سود / زیان خالص</h2><div className="mt-5 text-2xl font-extrabold text-success">{formatPrice(sumType("revenue") - sumType("expense"))}</div></section></div> : null}

      {tab === "balance" ? <div className="grid gap-4 md:grid-cols-2"><ReportCard title="دارایی‌ها" rows={leafAccounts.filter((a) => a.type === "asset")} total={sumType("asset")} /><ReportCard title="بدهی‌ها" rows={leafAccounts.filter((a) => a.type === "liability")} total={sumType("liability")} /><ReportCard title="حقوق صاحبان سهام" rows={leafAccounts.filter((a) => a.type === "equity")} total={sumType("equity")} /><section className="rounded-2xl border border-base-300 bg-base-100 p-5"><h2 className="font-bold">کنترل تراز</h2><Row label="دارایی‌ها" value={formatPrice(sumType("asset"))} /><Row label="بدهی‌ها + حقوق صاحبان سهام" value={formatPrice(sumType("liability") + sumType("equity") + sumType("revenue") - sumType("expense"))} strong /></section></div> : null}
    </div>
  );
}

function JournalTable({ rows }: { rows: Array<{ entry: typeof financeEntries.$inferSelect; line: typeof financeLines.$inferSelect; account: typeof financeAccounts.$inferSelect; partyName: string | null; partyPhone: string | null }> }) {
  return <div className="overflow-x-auto"><table className="table table-zebra table-sm w-full min-w-[850px] text-right text-xs"><thead className="bg-base-200/60 text-base-content/60"><tr><th className="p-3">تاریخ</th><th className="p-3">سند</th><th className="p-3">شرح</th><th className="p-3">حساب</th><th className="p-3">طرف حساب</th><th className="p-3">بدهکار</th><th className="p-3">بستانکار</th></tr></thead><tbody className="divide-y divide-base-200">{rows.map(({ entry, line, account, partyName, partyPhone }) => <tr key={line.id}><td className="p-3 whitespace-nowrap">{formatJalali(new Date(entry.documentDate + "T12:00:00Z"))}</td><td className="p-3 font-num"><Link href={`/admin/accounting/entries/${entry.id}`} className="font-bold text-success underline">{toFa(entry.number)} · روکش</Link></td><td className="p-3">{entry.description}</td><td className="p-3">{account.code} · {account.name}</td><td className="p-3">{partyName ?? (partyPhone ? <span dir="ltr">{partyPhone}</span> : "—")}</td><td className="p-3 font-num">{line.debit ? formatPrice(line.debit) : "—"}</td><td className="p-3 font-num">{line.credit ? formatPrice(line.credit) : "—"}</td></tr>)}{!rows.length ? <tr><td colSpan={7} className="p-8 text-center text-base-content/50">سندی در این بازه وجود ندارد.</td></tr> : null}</tbody></table></div>;
}

function Kpi({ label, amount, tone }: { label: string; amount: number; tone: "emerald" | "amber" | "indigo" | "cyan" | "slate" }) {
  const color = { emerald: "border-success/30 bg-success/10 text-success", amber: "border-warning/30 bg-warning/10 text-warning", indigo: "border-info/30 bg-info/10 text-info", cyan: "border-info/30 bg-info/10 text-info", slate: "border-base-300 bg-base-100 text-base-content" }[tone];
  return <div className={`rounded-2xl border p-4 ${color}`}><p className="text-xs opacity-70">{label}</p><b className="mt-3 block text-lg font-extrabold font-num">{formatPrice(amount)}</b></div>;
}

function Row({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) { return <div className={`flex items-center justify-between gap-2 border-b border-base-300 py-2 text-sm ${strong ? "font-extrabold" : "text-base-content/70"}`}><span>{label}</span><b className="font-num">{value}</b></div>; }

function ReportCard({ title, rows, total }: { title: string; rows: AccountBalance[]; total: number }) { return <section className="rounded-2xl border border-base-300 bg-base-100 p-5"><h2 className="mb-2 font-bold">{title}</h2>{rows.map((a) => <Row key={a.code} label={`${a.code} · ${a.name}`} value={formatPrice(net(a))} />)}<Row label="جمع" value={formatPrice(total)} strong /></section>; }

function PayoutStatus({ status }: { status: string }) { const label: Record<string, string> = { pending: "در انتظار", paid: "پرداخت‌شده", rejected: "رد شده", cancelled: "لغو شده" }; const colors: Record<string, string> = { pending: "bg-warning/10 text-warning", paid: "bg-success/10 text-success", rejected: "bg-error/10 text-error", cancelled: "bg-base-200 text-base-content" }; return <span className={`rounded-full px-2 py-1 text-[10px] font-bold ${colors[status] ?? "bg-base-200"}`}>{label[status] ?? status}</span>; }

function maskIban(value: string) { return `${value.slice(0, 4)}••••••••••••••••${value.slice(-4)}`; }
