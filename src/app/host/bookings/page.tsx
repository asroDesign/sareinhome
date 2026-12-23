import type { Metadata } from "next";
import { db } from "@/db";
import { bookingCancellationRequests, bookings, categories, properties } from "@/db/schema";
import { and, desc, eq, inArray } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Icon } from "@/components/Icon";
import { toFa } from "@/lib/format";
import { formatJalali } from "@/lib/jalali";
import { PageHeader } from "@/components/ui";
import { BookingAnalytics } from "@/components/analytics";
import { getBookingStats } from "@/lib/stats";
import { HostBookingsClient, type HostBookingRow } from "./HostBookingsClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "رزروهای دریافتی", robots: { index: false } };

export default async function HostBookingsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/host/bookings");

  const propIds = await db
    .select({ id: properties.id })
    .from(properties)
    .innerJoin(categories, eq(properties.categoryId, categories.id))
    .where(and(eq(categories.dealType, "daily"), user.role === "admin" ? undefined as never : eq(properties.userId, user.id)));
  const ids = propIds.map((r) => r.id);

  const rows = ids.length
    ? await db
        .select({ b: bookings, propTitle: properties.title, propSlug: properties.slug, propCover: properties.coverImage, cancellation: bookingCancellationRequests })
        .from(bookings)
        .leftJoin(properties, eq(bookings.propertyId, properties.id))
        .leftJoin(bookingCancellationRequests, eq(bookingCancellationRequests.bookingId, bookings.id))
        .where(inArray(bookings.propertyId, ids))
        .orderBy(desc(bookings.createdAt))
    : [];
  const stats = rows.length ? await getBookingStats(inArray(bookings.propertyId, ids)) : null;

  return (
    <div className="space-y-6">
      <PageHeader title="رزروهای دریافتی" icon="Calendar1" subtitle={`${toFa(rows.length)} رزرو ثبت شده روی اقامتگاه‌های شما`} />
      {stats ? <BookingAnalytics stats={stats} perspective="host" /> : null}

      {rows.length === 0 ? (
        <div className="rounded-box border border-dashed border-base-300 bg-base-100 p-16 text-center">
          <Icon name="Calendar1" size={56} color="#cbd5e1" />
          <div className="mt-4 font-medium text-base-content">هنوز رزروی دریافت نکرده‌اید</div>
        </div>
      ) : (
        <HostBookingsClient rows={rows.map(({ b, propTitle, propSlug, propCover, cancellation }): HostBookingRow => ({
          id: b.id, guestName: b.guestName, guestPhone: b.guestPhone,
          checkIn: formatJalali(b.checkIn), checkOut: formatJalali(b.checkOut),
          guestCount: b.guestCount, carCount: b.carCount, nights: b.nights,
          pricePerNight: b.pricePerNight, total: b.total, commissionRate: b.commissionRate,
          commission: b.commission, hostShare: b.hostShare, status: b.status,
          paymentStatus: b.paymentStatus, paymentMethod: b.paymentMethod,
          amountDueNow: b.amountDueNow, remainingAtProperty: b.remainingAtProperty,
          reservationCode: b.reservationCode, checkedInAt: b.checkedInAt?.toISOString() ?? null, fundsReleasedAt: b.fundsReleasedAt?.toISOString() ?? null,
          createdAt: formatJalali(b.createdAt), propTitle, propSlug, propCover,
          cancellation: cancellation ? {
            id: cancellation.id, status: cancellation.status, reason: cancellation.reason,
            rejectionReason: cancellation.rejectionReason, createdAt: formatJalali(cancellation.createdAt),
          } : null,
        }))} />
      )}
    </div>
  );
}
