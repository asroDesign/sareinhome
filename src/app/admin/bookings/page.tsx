import { JalaliDateField } from "@/components/JalaliDateField";
import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/db";
import { bookingCancellationRequests, bookings, properties, users } from "@/db/schema";
import { and, desc, eq, gte, ilike, lte, or, sql, type SQL } from "drizzle-orm";
import { Icon } from "@/components/Icon";
import { formatMoney, toFa } from "@/lib/format";
import { formatJalali } from "@/lib/jalali";
import { Badge, Card, EmptyState, PageHeader, TD, TH, Table } from "../_ui";
import { BookingAnalytics } from "@/components/analytics";
import { getBookingStats } from "@/lib/stats";
import BookingActions from "./BookingActions";
import { propertyHref } from "@/lib/property-url";
import { SelectInput, TextInput } from "@/components/forms";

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

  const stats = await getBookingStats();

  return (
    <div className="space-y-6">
      <PageHeader title="مدیریت رزروهای اجاره روزانه" icon="Calendar1" subtitle={`${toFa(stats.count)} رزرو ثبت شده`} />

      <BookingAnalytics stats={stats} perspective="platform" />

      {/* Filters */}
      <Card>
        <form method="get" className="flex flex-wrap items-center gap-2">
          <TextInput name="q" defaultValue={sp.q ?? ""} placeholder="جستجو در نام مهمان یا عنوان اقامتگاه..." className="min-w-0 flex-1" />
          <SelectInput name="status" defaultValue={sp.status ?? ""} className="min-w-44 shrink-0">
            <option value="">همه وضعیت‌ها</option>
            <option value="confirmed">تایید شده</option>
            <option value="pending">در انتظار</option>
            <option value="cancelled">لغو شده</option>
            <option value="completed">انجام شده</option>
          </SelectInput>
          <JalaliDateField name="from" defaultValue={sp.from ?? ""} label="از تاریخ" />
          <JalaliDateField name="to" defaultValue={sp.to ?? ""} label="تا تاریخ" />
          <button className="btn btn-primary shrink-0">اعمال</button>
          <Link href="/admin/bookings" className="btn btn-ghost shrink-0 border border-base-300">پاک‌سازی</Link>
        </form>
      </Card>

      {list.length === 0 ? <EmptyState title="رزروی یافت نشد" icon="Calendar1" /> : (
        <Table
              head={<tr><TH>#</TH><TH>اقامتگاه</TH><TH>مهمان</TH><TH>میزبان</TH><TH>تاریخ</TH><TH>ظرفیت</TH><TH>مبلغ کل</TH><TH>کمیسیون</TH><TH>سهم میزبان</TH><TH>وضعیت</TH><TH>عملیات</TH></tr>}
            >
              {list.map(({ b, propTitle, propSlug, propCover, hostName, hostPhone, cancellation }) => (
                <tr key={b.id} className="hover:bg-base-200/60">
                  <TD className="font-num text-base-content/60 font-medium">#{toFa(b.id)}</TD>
                  <TD>
                    <div className="flex items-center gap-2">
                      <div className="h-10 w-14 shrink-0 overflow-hidden rounded bg-base-200">
                        {propCover ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={propCover} alt="" className="h-full w-full object-cover" />
                        ) : null}
                      </div>
                      {propSlug ? (
                        <Link href={propertyHref(propSlug)} target="_blank" className="line-clamp-1 max-w-[160px] text-xs font-medium text-base-content hover:text-primary">{propTitle}</Link>
                      ) : <span className="text-base-content/60">—</span>}
                    </div>
                  </TD>
                  <TD>
                    <div className="font-medium text-base-content">{b.guestName}</div>
                    <div className="text-2xs text-base-content/60 font-num">{b.guestPhone}</div>
                  </TD>
                  <TD>
                    {hostName ? (
                      <>
                        <div className="text-base-content">{hostName}</div>
                        <div className="text-2xs text-base-content/60 font-num">{hostPhone}</div>
                      </>
                    ) : <span className="text-base-content/65 text-xs">—</span>}
                  </TD>
                  <TD className="text-2xs text-base-content/70 font-num">
                    <div>ورود: {formatJalali(b.checkIn)}</div>
                    <div>خروج: {formatJalali(b.checkOut)}</div>
                    <div className="mt-0.5 flex items-center gap-1 text-primary font-medium"><Icon name="Moon" size={14} /> {toFa(b.nights)} شب</div>
                  </TD>
                  <TD className="text-xs font-num">
                    <div className="flex items-center gap-1"><Icon name="People" size={14} /> {toFa(b.guestCount)}</div>
                    {b.carCount > 0 ? <div className="flex items-center gap-1"><Icon name="Car" size={14} /> {toFa(b.carCount)}</div> : null}
                  </TD>
                  <TD className="font-medium text-base-content font-num">{formatMoney(b.total)}</TD>
                  <TD className="font-num">
                    <div className="font-medium text-error">{formatMoney(b.commission)}</div>
                    <div className="text-2xs text-base-content/60">{toFa(b.commissionRate)}٪</div>
                  </TD>
                  <TD className="font-medium text-base-content font-num">{formatMoney(b.hostShare)}</TD>
                  <TD>{statusBadge(b.status)}{b.cancellationReason ? <div className="mt-1 max-w-48 text-2xs text-base-content/60">علت لغو: {b.cancellationReason}</div> : null}{b.refundAmount > 0 ? <div className="mt-1 text-2xs font-medium text-base-content">بازگشت: {formatMoney(b.refundAmount)}</div> : null}</TD>
                  <TD><BookingActions id={b.id} status={b.status} cancellation={cancellation ? { id: cancellation.id, status: cancellation.status, reason: cancellation.reason } : null} /></TD>
                </tr>
              ))}
            </Table>
      )}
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
