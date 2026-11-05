import Link from "next/link";
import { db } from "@/db";
import {
  agencies, bookings, categories, chatConversations, contactRequests,
  discountCodes, faqs, inquiries, orders, packages as pkgTbl, properties,
  reports, smsLogs, tickets, users, walletTx,
} from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { formatNumber, formatPrice, toFa } from "@/lib/format";
import { Icon } from "@/components/Icon";
import { propertyHref } from "@/lib/property-url";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [statsRow] = await db.execute<{
    users: number; agencies: number; properties: number; published: number; pending: number; archived: number;
    contacts: number; reports: number; chats: number; tickets: number; openTickets: number;
    packages: number; discounts: number; orders: number; paidOrders: number; revenue: number;
    bookings: number; bookingRevenue: number; commission: number; sms: number; inquiries: number; faqs: number;
  }>(sql`
    select
      (select count(*)::int from users) as users,
      (select count(*)::int from agencies) as agencies,
      (select count(*)::int from properties) as properties,
      (select count(*)::int from properties where status = 'published') as published,
      (select count(*)::int from properties where status = 'pending') as pending,
      (select count(*)::int from properties where status = 'archived') as archived,
      (select count(*)::int from contact_requests) as contacts,
      (select count(*)::int from reports) as reports,
      (select count(*)::int from chat_conversations) as chats,
      (select count(*)::int from tickets) as tickets,
      (select count(*)::int from tickets where status = 'open') as "openTickets",
      (select count(*)::int from packages) as packages,
      (select count(*)::int from discount_codes) as discounts,
      (select count(*)::int from orders) as orders,
      (select count(*)::int from orders where status = 'paid') as "paidOrders",
      coalesce((select sum(final_amount)::bigint::int from orders where status = 'paid'), 0) as revenue,
      (select count(*)::int from bookings) as bookings,
      coalesce((select sum(total)::bigint::int from bookings), 0) as "bookingRevenue",
      coalesce((select sum(commission)::bigint::int from bookings), 0) as commission,
      (select count(*)::int from sms_logs) as sms,
      (select count(*)::int from inquiries) as inquiries,
      (select count(*)::int from faqs) as faqs
  `).then((r) => r.rows);

  const s = statsRow ?? {
    users: 0, agencies: 0, properties: 0, published: 0, pending: 0, archived: 0,
    contacts: 0, reports: 0, chats: 0, tickets: 0, openTickets: 0,
    packages: 0, discounts: 0, orders: 0, paidOrders: 0, revenue: 0,
    bookings: 0, bookingRevenue: 0, commission: 0, sms: 0, inquiries: 0, faqs: 0,
  };

  const [recentProps, recentBookings, recentOrders, recentTickets, recentReports, recentInquiries] = await Promise.all([
    db.select({ id: properties.id, slug: properties.slug, title: properties.title, status: properties.status, price: properties.price, views: properties.views, createdAt: properties.createdAt })
      .from(properties).orderBy(desc(properties.createdAt)).limit(6),
    db.select().from(bookings).orderBy(desc(bookings.createdAt)).limit(5),
    db.select().from(orders).orderBy(desc(orders.createdAt)).limit(5),
    db.select().from(tickets).orderBy(desc(tickets.createdAt)).limit(5),
    db.select().from(reports).orderBy(desc(reports.createdAt)).limit(5),
    db.select().from(inquiries).orderBy(desc(inquiries.createdAt)).limit(5),
  ]);

  // silence unused var warnings for placeholder-safe imports
  void agencies; void categories; void chatConversations; void contactRequests;
  void discountCodes; void faqs; void pkgTbl; void smsLogs; void users; void walletTx;

  return (
    <div className="space-y-6 pb-8">
      <section className="relative isolate overflow-hidden rounded-[2rem] bg-slate-950 px-6 py-7 text-white shadow-xl shadow-slate-900/10 sm:px-9 sm:py-9">
        <div className="absolute -left-16 -top-24 -z-10 h-72 w-72 rounded-full border border-white/10" />
        <div className="absolute -left-2 -top-12 -z-10 h-48 w-48 rounded-full border border-white/10" />
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div><div className="text-xs font-bold text-emerald-300">مرکز کنترل املاک‌یاب</div><h1 className="mt-3 text-2xl font-black sm:text-3xl">نمای کلی سامانه</h1><p className="mt-2 text-sm leading-7 text-slate-300">وضعیت کسب‌وکار، فعالیت‌های اخیر و موارد نیازمند رسیدگی را یکجا ببینید.</p></div>
          <Link href="/" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-white/15 bg-white/5 px-4 text-xs font-bold text-white transition hover:bg-white/10">مشاهده وب‌سایت <span className="mr-2">←</span></Link>
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="کاربران" value={s.users} caption="حساب‌های ثبت‌شده" href="/admin/users" />
        <StatCard label="آژانس‌ها" value={s.agencies} caption="آژانس‌های سامانه" href="/admin/agencies" />
        <StatCard label="آگهی منتشرشده" value={s.published} caption="قابل مشاهده برای کاربران" href="/admin/properties?status=published" />
        <StatCard label="نیازمند بررسی" value={s.pending} caption="آگهی‌های منتظر تأیید" href="/admin/properties?status=pending" emphasis />
        <StatCard label="رزروها" value={s.bookings} caption="کل رزروهای اقامتگاه" href="/admin/bookings" />
        <StatCard label="پرداخت موفق" value={s.paidOrders} caption="سفارش‌های پرداخت‌شده" href="/admin/orders" />
        <StatCard label="درآمد سفارش‌ها" value={s.revenue} caption="مجموع پرداخت موفق" href="/admin/accounting" priceMode />
        <StatCard label="کمیسیون رزرو" value={s.commission} caption="درآمد ثبت‌شده از رزروها" href="/admin/accounting" priceMode />
      </div>

      <section className="grid gap-3 md:grid-cols-3 xl:grid-cols-5">
        <Link href="/admin/tickets" className="flex items-center justify-between rounded-2xl border border-orange-200 bg-orange-50 p-4 transition hover:border-orange-300"><span><span className="block text-xs font-bold text-orange-950">تیکت‌های باز</span><span className="mt-1 block text-[10px] text-orange-800/70">پاسخ‌گویی پشتیبانی</span></span><b className="text-2xl text-orange-800 font-num">{toFa(s.openTickets)}</b></Link>
        <Link href="/admin/reports" className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 p-4 transition hover:border-rose-300"><span><span className="block text-xs font-bold text-rose-950">گزارش‌های تخلف</span><span className="mt-1 block text-[10px] text-rose-800/70">گزارش‌های ثبت‌شده</span></span><b className="text-2xl text-rose-800 font-num">{toFa(s.reports)}</b></Link>
        <Link href="/admin/host-requests" className="flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50 p-4 transition hover:border-amber-300"><span><span className="block text-xs font-bold text-amber-950">درخواست میزبانی</span><span className="mt-1 block text-[10px] text-amber-800/70">بررسی و فعال‌سازی میزبان‌ها</span></span><span className="text-sm font-bold text-amber-800">مدیریت ←</span></Link>
        <Link href="/admin/properties?status=archived" className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 p-4 transition hover:border-slate-300"><span><span className="block text-xs font-bold text-slate-800">آگهی‌های آرشیو</span><span className="mt-1 block text-[10px] text-slate-500">آرشیوشده‌ها</span></span><b className="text-2xl text-slate-700 font-num">{toFa(s.archived)}</b></Link>
        <Link href="/admin/sms" className="flex items-center justify-between rounded-2xl border border-cyan-200 bg-cyan-50 p-4 transition hover:border-cyan-300"><span><span className="block text-xs font-bold text-cyan-950">پیامک‌ها</span><span className="mt-1 block text-[10px] text-cyan-800/70">گزارش ارسال پیامک</span></span><b className="text-2xl text-cyan-800 font-num">{toFa(s.sms)}</b></Link>
      </section>

      {/* Two-column grid of recent activity */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="آخرین آگهی‌ها" link={{ href: "/admin/properties", label: "مدیریت آگهی‌ها" }}>
          <div className="divide-y divide-slate-100">
            {recentProps.map((p) => (
              <Link key={p.id} href={propertyHref(p.slug)} className="flex items-center justify-between gap-3 py-3 text-xs hover:bg-slate-50">
                <div className="min-w-0 flex-1">
                  <div className="line-clamp-1 font-bold text-slate-800">{p.title}</div>
                  <div className="mt-0.5 text-[10px] text-slate-500">
                    {statusBadge(p.status)} • {toFa(p.views)} بازدید
                  </div>
                </div>
                <div className="text-left font-bold text-emerald-700 font-num">{formatPrice(p.price)}</div>
              </Link>
            ))}
          </div>
        </Panel>

        <Panel title="آخرین پرداخت‌ها" link={{ href: "/admin/orders", label: "همه پرداخت‌ها" }}>
          <div className="divide-y divide-slate-100">
            {recentOrders.length === 0 ? <div className="py-6 text-center text-xs text-slate-500">سفارشی ثبت نشده.</div> : null}
            {recentOrders.map((o) => (
              <div key={o.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                <div>
                  <div className="font-bold text-slate-800">#{toFa(o.id)}</div>
                  <div className="text-[10px] text-slate-500 font-mono">{o.gatewayAuthority?.slice(0, 20)}</div>
                </div>
                <div className="text-left">
                  <div className="font-bold text-emerald-700 font-num">{formatPrice(o.finalAmount)}</div>
                  <div className={`text-[10px] ${o.status === "paid" ? "text-emerald-600" : "text-amber-600"}`}>{o.status}</div>
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="رزروهای اخیر" link={{ href: "/admin/bookings", label: "همه رزروها" }}>
          <div className="divide-y divide-slate-100">
            {recentBookings.length === 0 ? <div className="py-6 text-center text-xs text-slate-500">رزروی ثبت نشده.</div> : null}
            {recentBookings.map((b) => (
              <div key={b.id} className="flex items-center justify-between py-3 text-xs">
                <div>
                  <div className="font-bold text-slate-800">{b.guestName}</div>
                  <div className="text-[10px] text-slate-500 font-num">{toFa(b.nights)} شب • کمیسیون {toFa(b.commissionRate)}٪</div>
                </div>
                <div className="text-left">
                  <div className="font-bold text-emerald-700 font-num">{formatPrice(b.total)}</div>
                  <div className="text-[10px] text-slate-500">سهم سیستم: {formatPrice(b.commission)}</div>
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="تیکت‌های اخیر" link={{ href: "/admin/tickets", label: "همه تیکت‌ها" }}>
          {recentTickets.map((t) => (
            <div key={t.id} className="border-b border-slate-100 py-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800">#{toFa(t.id)} — {t.subject}</span>
                <span className={`rounded-md px-2 py-0.5 ${t.status === "open" ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"}`}>
                  {t.status === "open" ? "در انتظار" : "بسته"}
                </span>
              </div>
            </div>
          ))}
          {recentTickets.length === 0 ? <div className="py-4 text-center text-xs text-slate-500">تیکتی نیست.</div> : null}
        </Panel>

        <Panel title="گزارش‌های تخلف" link={{ href: "/admin/reports", label: "همه گزارش‌ها" }}>
          {recentReports.length === 0 ? <div className="py-4 text-center text-xs text-slate-500">گزارشی نیست.</div> : null}
          {recentReports.map((r) => (
            <div key={r.id} className="border-b border-slate-100 py-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1 font-bold text-slate-800"><Icon name="Flag" size={14} /> {r.reason}</span>
                <span className={`rounded-md px-2 py-0.5 ${r.status === "open" ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>{r.status}</span>
              </div>
              {r.description ? <div className="mt-1 text-slate-500">{r.description}</div> : null}
            </div>
          ))}
        </Panel>

        <Panel title="استعلام‌های هوشمند" link={{ href: "/admin/inquiries", label: "همه استعلام‌ها" }}>
          {recentInquiries.length === 0 ? <div className="py-4 text-center text-xs text-slate-500">استعلامی نیست.</div> : null}
          {recentInquiries.map((i) => (
            <div key={i.id} className="border-b border-slate-100 py-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800">#{toFa(i.id)} — {i.requesterName}</span>
                <span className="text-emerald-700 font-num">{toFa(i.notifiedCount)} میزبان</span>
              </div>
            </div>
          ))}
        </Panel>
      </div>
    </div>
  );
}

function StatCard({ label, value, caption, priceMode, href, emphasis = false }: { label: string; value: number; caption: string; priceMode?: boolean; href: string; emphasis?: boolean }) {
  return (
    <Link href={href} className={`group rounded-2xl border p-5 transition hover:-translate-y-0.5 hover:shadow-lg ${emphasis ? "border-amber-200 bg-amber-50/60 hover:border-amber-300 hover:shadow-amber-950/5" : "border-slate-200 bg-white hover:border-emerald-200 hover:shadow-emerald-950/5"}`}>
      <div className="flex items-center justify-between gap-2"><span className="text-xs font-bold text-slate-500">{label}</span><span className={`h-2 w-2 rounded-full ${emphasis ? "bg-amber-500" : "bg-emerald-500"}`} /></div>
      <div className="mt-4 text-2xl font-black tracking-tight text-slate-900 font-num">{priceMode ? formatPrice(value) : toFa(formatNumber(value))}</div>
      <div className="mt-2 text-[10px] text-slate-400 group-hover:text-slate-600">{caption}</div>
    </Link>
  );
}

function Panel({ title, children, link }: { title: string; children: React.ReactNode; link?: { href: string; label: string } }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-3 flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="font-extrabold text-slate-900">{title}</div>
        {link ? (
          <Link href={link.href} className="whitespace-nowrap text-[11px] font-bold text-emerald-700 hover:underline">{link.label} ←</Link>
        ) : null}
      </div>
      {children}
    </section>
  );
}

function statusBadge(status: string) {
  switch (status) {
    case "published": return "منتشر";
    case "pending": return "در انتظار";
    case "rejected": return "رد شده";
    case "archived": return "آرشیو";
    default: return status;
  }
}
