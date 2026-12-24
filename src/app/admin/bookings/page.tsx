import { Suspense } from "react";
import { AnalyticsSkeleton, TableSkeleton } from "@/components/Loading";
import { Thumb } from "@/components/Thumb";
import { JalaliDateField } from "@/components/JalaliDateField";
import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/db";
import { bookingCancellationRequests, bookings, properties, users } from "@/db/schema";
import { and, desc, eq, gte, ilike, lte, or, sql, type SQL } from "drizzle-orm";
import { Icon } from "@/components/Icon";
import { formatMoney, toFa } from "@/lib/format";
import { formatJalali } from "@/lib/jalali";
import { Badge, Card, EmptyState, PageHeader, Pagination, TD, TH, Table } from "../_ui";
import { BookingAnalytics } from "@/components/analytics";
import { getBookingStats } from "@/lib/stats";
import BookingActions from "./BookingActions";
import { propertyHref } from "@/lib/property-url";
import { SelectInput, TextInput } from "@/components/forms";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "مدیریت رزروها", robots: { index: false } };

const PER_PAGE = 20;
type SP = { q?: string; status?: string; from?: string; to?: string; page?: string };

const validDate = (value?: string) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date : null;
};

/** The filter bar renders at once; the statistics and the table stream in separately. */
export default async function BookingsAdminPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  return (
    <div className="space-y-6">
      <PageHeader title="مدیریت رزروهای اجاره روزانه" icon="Calendar1" subtitle="آمار، جستجو و رسیدگی به رزروها" />

      <Suspense fallback={<AnalyticsSkeleton />}>
        <Analytics />
      </Suspense>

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

      <Suspense key={JSON.stringify(sp)} fallback={<TableSkeleton rows={8} cols={6} />}>
        <BookingsTable sp={sp} />
      </Suspense>
    </div>
  );
}

async function Analytics() {
  return <BookingAnalytics stats={await getBookingStats()} perspective="platform" />;
}

async function BookingsTable({ sp }: { sp: SP }) {
  const page = Math.max(1, Math.floor(Number(sp.page)) || 1);
  const wheres: SQL[] = [];
  if (sp.q) {
    wheres.push(or(
      ilike(bookings.guestName, `%${sp.q}%`),
      ilike(bookings.guestPhone, `%${sp.q}%`),
      ilike(properties.title, `%${sp.q}%`),
    )!);
  }
  const from = validDate(sp.from);
  const to = validDate(sp.to);
  if (sp.status) wheres.push(eq(bookings.status, sp.status));
  if (from) wheres.push(gte(bookings.checkIn, from));
  if (to) wheres.push(lte(bookings.checkOut, to));
  const where = wheres.length ? and(...wheres) : undefined;

  const counting = db.select({ total: sql<number>`count(*)::int` }).from(bookings).$dynamic();
  // Only the text search looks at the listing title.
  if (sp.q) counting.leftJoin(properties, eq(bookings.propertyId, properties.id));

  const [list, [{ total }]] = await Promise.all([
    db
      .select({
        b: {
          id: bookings.id, guestName: bookings.guestName, guestPhone: bookings.guestPhone,
          checkIn: bookings.checkIn, checkOut: bookings.checkOut, nights: bookings.nights,
          guestCount: bookings.guestCount, carCount: bookings.carCount, total: bookings.total,
          commission: bookings.commission, commissionRate: bookings.commissionRate, hostShare: bookings.hostShare,
          status: bookings.status, cancellationReason: bookings.cancellationReason, refundAmount: bookings.refundAmount,
        },
        propTitle: properties.title, propSlug: properties.slug, propCover: properties.coverImage,
        hostName: users.name, hostPhone: users.phone,
        cancellation: { id: bookingCancellationRequests.id, status: bookingCancellationRequests.status, reason: bookingCancellationRequests.reason },
      })
      .from(bookings)
      .leftJoin(properties, eq(bookings.propertyId, properties.id))
      .leftJoin(users, eq(bookings.hostId, users.id))
      .leftJoin(bookingCancellationRequests, eq(bookingCancellationRequests.bookingId, bookings.id))
      .where(where)
      // Bookings waiting for a cancellation decision stay on top.
      .orderBy(
        desc(sql<number>`case when ${bookingCancellationRequests.status} = 'pending' then 1 else 0 end`),
        desc(bookings.createdAt), desc(bookings.id),
      )
      .limit(PER_PAGE)
      .offset((page - 1) * PER_PAGE),
    counting.where(where),
  ]);

  const pageHref = (n: number) => {
    const query = new URLSearchParams();
    for (const key of ["q", "status", "from", "to"] as const) if (sp[key]) query.set(key, sp[key]);
    if (n > 1) query.set("page", String(n));
    return `/admin/bookings${query.size ? `?${query}` : ""}`;
  };

  if (list.length === 0) return <EmptyState title="رزروی یافت نشد" icon="Calendar1" />;
  return (
    <div className="space-y-4">
        <Table
              head={<tr><TH>#</TH><TH>اقامتگاه</TH><TH>مهمان</TH><TH>میزبان</TH><TH>اقامت</TH><TH>مبلغ</TH><TH>وضعیت</TH><TH>عملیات</TH></tr>}
            >
              {list.map(({ b, propTitle, propSlug, propCover, hostName, hostPhone, cancellation }) => (
                <tr key={b.id} className="hover:bg-base-200/60">
                  <TD className="font-num text-base-content/60 font-medium">#{toFa(b.id)}</TD>
                  <TD>
                    <div className="flex items-center gap-2">
                      <div className="h-10 w-14 shrink-0 overflow-hidden rounded bg-base-200">
                        {propCover ? (
                          <Thumb src={propCover} width={56} height={40} className="h-full w-full" />
                        ) : null}
                      </div>
                      {propSlug ? (
                        <Link href={propertyHref(propSlug)} prefetch={false} target="_blank" className="line-clamp-1 max-w-[160px] text-xs font-medium text-base-content hover:text-primary">{propTitle}</Link>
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
                  <TD className="whitespace-nowrap text-2xs text-base-content/70 font-num">
                    <div>ورود: {formatJalali(b.checkIn)}</div>
                    <div>خروج: {formatJalali(b.checkOut)}</div>
                    <div className="mt-0.5 flex items-center gap-3">
                      <span className="flex items-center gap-1 font-medium text-primary"><Icon name="Moon" size={14} /> {toFa(b.nights)} شب</span>
                      <span className="flex items-center gap-1"><Icon name="People" size={14} /> {toFa(b.guestCount)} نفر</span>
                      {b.carCount > 0 ? <span className="flex items-center gap-1"><Icon name="Car" size={14} /> {toFa(b.carCount)}</span> : null}
                    </div>
                  </TD>
                  <TD className="whitespace-nowrap font-num">
                    <div className="font-medium text-base-content">{formatMoney(b.total)}</div>
                    <div className="text-2xs text-base-content/70">کمیسیون ({toFa(b.commissionRate)}٪): {formatMoney(b.commission)}</div>
                    <div className="text-2xs text-base-content/70">سهم میزبان: {formatMoney(b.hostShare)}</div>
                  </TD>
                  <TD>{statusBadge(b.status)}{b.cancellationReason ? <div className="mt-1 max-w-48 text-2xs text-base-content/60">علت لغو: {b.cancellationReason}</div> : null}{b.refundAmount > 0 ? <div className="mt-1 text-2xs font-medium text-base-content">بازگشت: {formatMoney(b.refundAmount)}</div> : null}</TD>
                  <TD><BookingActions id={b.id} status={b.status} cancellation={cancellation} /></TD>
                </tr>
              ))}
            </Table>
      <Pagination page={page} total={total} perPage={PER_PAGE} href={pageHref} />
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
