import { JalaliDateField } from "@/components/JalaliDateField";
import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/db";
import { bookingCancellationRequests, bookings, properties, users } from "@/db/schema";
import { and, desc, eq, gte, ilike, lte, or, sql, type SQL } from "drizzle-orm";
import { Icon } from "@/components/Icon";
import { formatPrice, toFa } from "@/lib/format";
import { formatJalali } from "@/lib/jalali";
import { Badge, Card, EmptyState, PageHeader, TD, TH, Table } from "../_ui";
import BookingActions from "./BookingActions";
import { propertyHref } from "@/lib/property-url";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "مدیریت رزروها", robots: { index: false } };

type SP = { q?: string; status?: string; from?: string; to?: string };

export default async function BookingsAdminPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;

  const wheres: SQL[] = [];
  if (sp.q) {
    wheres.push(or(
      ilike(bookings.guestName, `%${sp.q}%`),
      ilike(bookings.guestPhone, `%${sp.q}%`),
      ilike(properties.title, `%${sp.q}%`),
    )!);
  }
  if (sp.status) wheres.push(eq(bookings.status, sp.status));
  if (sp.from) wheres.push(gte(bookings.checkIn, new Date(sp.from)));
  if (sp.to) wheres.push(lte(bookings.checkOut, new Date(sp.to)));

  const list = await db
    .select({
      b: bookings,
      propTitle: properties.title, propSlug: properties.slug, propCover: properties.coverImage,
      hostName: users.name, hostPhone: users.phone,
      cancellation: bookingCancellationRequests,
    })
    .from(bookings)
    .leftJoin(properties, eq(bookings.propertyId, properties.id))
    .leftJoin(users, eq(bookings.hostId, users.id))
    .leftJoin(bookingCancellationRequests, eq(bookingCancellationRequests.bookingId, bookings.id))
    .where(wheres.length ? and(...wheres) : undefined)
    .orderBy(
      desc(sql<number>`case when ${bookingCancellationRequests.status} = 'pending' then 1 else 0 end`),
      desc(bookings.createdAt),
    )
    .limit(100);

  const [stats] = await db.execute<{
    total: number; confirmed: number; pending: number; cancelled: number;
    revenue: number; commission: number; hostShare: number; nights: number;
    upcoming: number; ongoing: number;
  }>(sql`
    select
      (select count(*)::int from bookings) as total,
      (select count(*)::int from bookings where status = 'confirmed') as confirmed,
      (select count(*)::int from bookings where status = 'pending') as pending,
      (select count(*)::int from bookings where status = 'cancelled') as cancelled,
      coalesce((select sum(total)::bigint::int from bookings where status = 'confirmed'), 0) as revenue,
      coalesce((select sum(commission)::bigint::int from bookings where status = 'confirmed'), 0) as commission,
      coalesce((select sum(host_share)::bigint::int from bookings where status = 'confirmed'), 0) as "hostShare",
      coalesce((select sum(nights)::int from bookings where status = 'confirmed'), 0) as nights,
      (select count(*)::int from bookings where status = 'confirmed' and check_in > now()) as upcoming,
      (select count(*)::int from bookings where status = 'confirmed' and check_in <= now() and check_out >= now()) as ongoing
  `).then((r) => r.rows);

  const s = stats ?? { total: 0, confirmed: 0, pending: 0, cancelled: 0, revenue: 0, commission: 0, hostShare: 0, nights: 0, upcoming: 0, ongoing: 0 };

  return (
    <div className="space-y-6">
      <PageHeader title="مدیریت رزروهای اجاره روزانه" icon="Calendar1" subtitle={`${toFa(s.total)} رزرو ثبت شده`} />

      {/* KPI cards */}
      <div className="grid gap-3 md:grid-cols-4">
        <StatCard i="Calendar1" l="کل رزروها" v={toFa(s.total)} color="from-emerald-500 to-teal-600" />
        <StatCard i="Play" l="در حال اقامت" v={toFa(s.ongoing)} color="from-cyan-500 to-blue-600" />
        <StatCard i="Clock" l="رزروهای پیش‌رو" v={toFa(s.upcoming)} color="from-amber-500 to-orange-600" />
        <StatCard i="CloseCircle" l="لغو شده" v={toFa(s.cancelled)} color="from-rose-500 to-pink-600" />
      </div>

      {/* Financial */}
      <div className="grid gap-3 md:grid-cols-4">
        <StatCard i="MoneyRecive" l="مجموع درآمد رزروها" v={formatPrice(s.revenue)} color="from-emerald-600 to-green-700" />
        <StatCard i="Chart" l="کمیسیون سیستم" v={formatPrice(s.commission)} color="from-fuchsia-500 to-pink-600" />
        <StatCard i="Wallet2" l="سهم میزبان‌ها" v={formatPrice(s.hostShare)} color="from-indigo-500 to-purple-600" />
        <StatCard i="Moon" l="مجموع شب‌ها" v={toFa(s.nights)} color="from-slate-700 to-slate-900" />
      </div>

      {/* Filters */}
      <Card>
        <form method="get" className="flex flex-wrap items-center gap-2">
          <input name="q" defaultValue={sp.q ?? ""} placeholder="جستجو در نام مهمان یا عنوان اقامتگاه..." className="flex-1 min-w-[200px] rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          <select name="status" defaultValue={sp.status ?? ""} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
            <option value="">همه وضعیت‌ها</option>
            <option value="confirmed">تایید شده</option>
            <option value="pending">در انتظار</option>
            <option value="cancelled">لغو شده</option>
            <option value="completed">انجام شده</option>
          </select>
          <JalaliDateField name="from" defaultValue={sp.from ?? ""} label="از تاریخ" />
          <JalaliDateField name="to" defaultValue={sp.to ?? ""} label="تا تاریخ" />
          <button className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white">اعمال</button>
          <Link href="/admin/bookings" className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600">پاک‌سازی</Link>
        </form>
      </Card>

      {list.length === 0 ? <EmptyState title="رزروی یافت نشد" icon="Calendar1" /> : (
        <Card>
          <div className="overflow-x-auto">
            <Table
              head={<tr><TH>#</TH><TH>اقامتگاه</TH><TH>مهمان</TH><TH>میزبان</TH><TH>تاریخ</TH><TH>ظرفیت</TH><TH>مبلغ کل</TH><TH>کمیسیون</TH><TH>سهم میزبان</TH><TH>وضعیت</TH><TH>عملیات</TH></tr>}
            >
              {list.map(({ b, propTitle, propSlug, propCover, hostName, hostPhone, cancellation }) => (
                <tr key={b.id} className="hover:bg-slate-50">
                  <TD className="font-num text-slate-500 font-bold">#{toFa(b.id)}</TD>
                  <TD>
                    <div className="flex items-center gap-2">
                      <div className="h-10 w-14 shrink-0 overflow-hidden rounded bg-slate-100">
                        {propCover ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={propCover} alt="" className="h-full w-full object-cover" />
                        ) : null}
                      </div>
                      {propSlug ? (
                        <Link href={propertyHref(propSlug)} target="_blank" className="line-clamp-1 max-w-[160px] text-xs font-bold text-slate-800 hover:text-emerald-700">{propTitle}</Link>
                      ) : <span className="text-slate-500">—</span>}
                    </div>
                  </TD>
                  <TD>
                    <div className="font-bold text-slate-800">{b.guestName}</div>
                    <div className="text-[10px] text-slate-500 font-num">{b.guestPhone}</div>
                  </TD>
                  <TD>
                    {hostName ? (
                      <>
                        <div className="text-slate-700">{hostName}</div>
                        <div className="text-[10px] text-slate-500 font-num">{hostPhone}</div>
                      </>
                    ) : <span className="text-slate-400 text-xs">—</span>}
                  </TD>
                  <TD className="text-[10px] text-slate-600 font-num">
                    <div>ورود: {formatJalali(b.checkIn)}</div>
                    <div>خروج: {formatJalali(b.checkOut)}</div>
                    <div className="mt-0.5 flex items-center gap-1 text-emerald-700 font-bold"><Icon name="Moon" size={14} /> {toFa(b.nights)} شب</div>
                  </TD>
                  <TD className="text-xs font-num">
                    <div className="flex items-center gap-1"><Icon name="People" size={14} /> {toFa(b.guestCount)}</div>
                    {b.carCount > 0 ? <div className="flex items-center gap-1"><Icon name="Car" size={14} /> {toFa(b.carCount)}</div> : null}
                  </TD>
                  <TD className="font-bold text-slate-800 font-num">{formatPrice(b.total)}</TD>
                  <TD className="font-num">
                    <div className="font-bold text-rose-600">{formatPrice(b.commission)}</div>
                    <div className="text-[10px] text-slate-500">{toFa(b.commissionRate)}٪</div>
                  </TD>
                  <TD className="font-bold text-emerald-700 font-num">{formatPrice(b.hostShare)}</TD>
                  <TD>{statusBadge(b.status)}{b.cancellationReason ? <div className="mt-1 max-w-48 text-[10px] text-slate-500">علت لغو: {b.cancellationReason}</div> : null}{b.refundAmount > 0 ? <div className="mt-1 text-[10px] font-bold text-emerald-700">بازگشت: {formatPrice(b.refundAmount)}</div> : null}</TD>
                  <TD><BookingActions id={b.id} status={b.status} cancellation={cancellation ? { id: cancellation.id, status: cancellation.status, reason: cancellation.reason } : null} /></TD>
                </tr>
              ))}
            </Table>
          </div>
        </Card>
      )}
    </div>
  );
}

function StatCard({ i, l, v, color }: { i: Parameters<typeof Icon>[0]["name"]; l: string; v: string; color: string }) {
  return (
    <div className={`rounded-2xl bg-gradient-to-br ${color} p-4 text-white`}>
      <div className="flex items-center justify-between">
        <Icon name={i} size={22} color="white" variant="Bold" />
        <span className="text-xs opacity-80">{l}</span>
      </div>
      <div className="mt-2 text-lg font-extrabold font-num">{v}</div>
    </div>
  );
}

function statusBadge(status: string) {
  const map: Record<string, { c: "green" | "amber" | "rose" | "slate" | "indigo" | "cyan"; t: string }> = {
    confirmed: { c: "green", t: "تایید" }, pending: { c: "amber", t: "در انتظار" },
    cancelled: { c: "rose", t: "لغو" }, completed: { c: "indigo", t: "انجام شد" },
  };
  const m = map[status] ?? { c: "slate" as const, t: status };
  return <Badge color={m.c}>{m.t}</Badge>;
}
