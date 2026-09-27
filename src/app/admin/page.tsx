import Link from "next/link";
import { db } from "@/db";
import {
  agencies, bookings, categories, chatConversations, contactRequests,
  discountCodes, faqs, inquiries, orders, packages as pkgTbl, properties,
  reports, smsLogs, tickets, users, walletTx,
} from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { formatNumber, formatPrice, toFa } from "@/lib/format";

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
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">📊 داشبورد مدیریت</h1>
          <p className="mt-1 text-sm text-slate-500">نمای کلی عملکرد سامانه</p>
        </div>
        <Link href="/" className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
          مشاهده سایت ←
        </Link>
      </div>

      {/* Key metrics */}
      <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-4">
        <StatCard label="کاربران" value={s.users} icon="👥" color="from-indigo-500 to-purple-600" href="/admin/users" />
        <StatCard label="آژانس‌ها" value={s.agencies} icon="🏢" color="from-emerald-500 to-teal-600" href="/admin/agencies" />
        <StatCard label="آگهی‌های منتشر شده" value={s.published} icon="🏠" color="from-amber-500 to-orange-600" href="/admin/properties?status=published" />
        <StatCard label="در انتظار تایید" value={s.pending} icon="⏳" color="from-rose-500 to-pink-600" href="/admin/properties?status=pending" />
        <StatCard label="آرشیو شده" value={s.archived} icon="📁" color="from-slate-500 to-slate-700" href="/admin/properties?status=archived" />
        <StatCard label="سفارشات پرداخت شده" value={s.paidOrders} icon="💳" color="from-cyan-500 to-blue-600" href="/admin/orders" />
        <StatCard label="درآمد پکیج‌ها" value={s.revenue} icon="💰" color="from-emerald-600 to-green-700" href="/admin/orders" priceMode />
        <StatCard label="کمیسیون رزرو" value={s.commission} icon="💸" color="from-fuchsia-500 to-pink-600" href="/admin/bookings" priceMode />
        <StatCard label="رزروها" value={s.bookings} icon="📅" color="from-violet-500 to-fuchsia-600" href="/admin/bookings" />
        <StatCard label="گزارش تخلف" value={s.reports} icon="🚩" color="from-red-500 to-rose-600" href="/admin/reports" />
        <StatCard label="تیکت‌های باز" value={s.openTickets} icon="🎫" color="from-orange-500 to-red-600" href="/admin/tickets" />
        <StatCard label="پیامک ارسال شده" value={s.sms} icon="📱" color="from-teal-500 to-cyan-600" href="/admin/sms" />
      </div>

      {/* Two-column grid of recent activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="🏠 آخرین آگهی‌ها" link={{ href: "/admin/properties", label: "مدیریت آگهی‌ها" }}>
          <div className="divide-y divide-slate-100">
            {recentProps.map((p) => (
              <Link key={p.id} href={`/properties/${p.slug}`} className="flex items-center justify-between gap-3 py-3 text-xs hover:bg-slate-50">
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

        <Panel title="💳 آخرین سفارشات پرداخت" link={{ href: "/admin/orders", label: "همه پرداخت‌ها" }}>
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

        <Panel title="📅 رزروهای اخیر" link={{ href: "/admin/bookings", label: "همه رزروها" }}>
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

        <Panel title="🎫 تیکت‌های اخیر" link={{ href: "/admin/tickets", label: "همه تیکت‌ها" }}>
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

        <Panel title="🚩 گزارش‌های تخلف" link={{ href: "/admin/reports", label: "همه گزارش‌ها" }}>
          {recentReports.length === 0 ? <div className="py-4 text-center text-xs text-slate-500">گزارشی نیست.</div> : null}
          {recentReports.map((r) => (
            <div key={r.id} className="border-b border-slate-100 py-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800">🚩 {r.reason}</span>
                <span className={`rounded-md px-2 py-0.5 ${r.status === "open" ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>{r.status}</span>
              </div>
              {r.description ? <div className="mt-1 text-slate-500">{r.description}</div> : null}
            </div>
          ))}
        </Panel>

        <Panel title="🎯 استعلام‌های هوشمند" link={{ href: "/admin/inquiries", label: "همه استعلام‌ها" }}>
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

function StatCard({ label, value, icon, color, priceMode, href }: { label: string; value: number; icon: string; color: string; priceMode?: boolean; href?: string }) {
  const inner = (
    <div className={`rounded-2xl bg-gradient-to-br ${color} p-4 text-white shadow-sm transition hover:scale-[1.02] hover:shadow-md`}>
      <div className="flex items-center justify-between">
        <span className="text-2xl">{icon}</span>
        <span className="text-xs opacity-80">{label}</span>
      </div>
      <div className="mt-3 text-lg font-extrabold font-num">
        {priceMode ? formatPrice(value) : toFa(formatNumber(value))}
      </div>
    </div>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}

function Panel({ title, children, link }: { title: string; children: React.ReactNode; link?: { href: string; label: string } }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="mb-3 flex items-center justify-between">
        <div className="font-bold text-slate-900">{title}</div>
        {link ? (
          <Link href={link.href} className="text-xs font-bold text-emerald-700 hover:underline">{link.label} ←</Link>
        ) : null}
      </div>
      {children}
    </div>
  );
}

function statusBadge(status: string) {
  switch (status) {
    case "published": return "✅ منتشر";
    case "pending": return "⏳ در انتظار";
    case "rejected": return "❌ رد شده";
    case "archived": return "📁 آرشیو";
    default: return status;
  }
}
