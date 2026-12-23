import type { Metadata } from "next";
import { db } from "@/db";
import { bookings, properties } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { formatJalali } from "@/lib/jalali";
import { MyBookingsClient, type MyBooking } from "./MyBookingsClient";
import { PageHeader } from "@/components/ui";
import { BookingAnalytics } from "@/components/analytics";
import { getBookingStats } from "@/lib/stats";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "رزروهای من", robots: { index: false } };

export default async function MyBookingsPage() {
  const user = await getSessionUser();
  if (!user?.isVerified) redirect("/login?next=/dashboard/bookings");
  const rows = await db
    .select({ b: bookings, propTitle: properties.title, propSlug: properties.slug, propCover: properties.coverImage })
    .from(bookings)
    .leftJoin(properties, eq(bookings.propertyId, properties.id))
    .where(eq(bookings.guestPhone, user.phone))
    .orderBy(desc(bookings.createdAt));

  const view: MyBooking[] = rows.map(({ b, propTitle, propSlug, propCover }) => ({
    id: b.id, guestName: b.guestName, checkIn: formatJalali(b.checkIn), checkOut: formatJalali(b.checkOut),
    nights: b.nights, guestCount: b.guestCount, carCount: b.carCount, total: b.total, amountDueNow: b.amountDueNow,
    remainingAtProperty: b.remainingAtProperty, status: b.status, paymentStatus: b.paymentStatus,
    reservationCode: b.reservationCode, propTitle, propSlug, propCover, createdAt: formatJalali(b.createdAt),
    canCancel: ["pending", "confirmed"].includes(b.status) && !b.checkedInAt && !b.fundsReleasedAt && b.checkIn.toISOString().slice(0, 10) > new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()),
    cancellationReason: b.cancellationReason, refundAmount: b.refundAmount,
  }));
  const stats = view.length ? await getBookingStats(eq(bookings.guestPhone, user.phone)) : null;
  return (
    <div className="space-y-6">
      <PageHeader title="رزروهای من" icon="Calendar1" subtitle="وضعیت اقامت‌ها و پرداخت‌های شما" />
      {stats ? <BookingAnalytics stats={stats} perspective="guest" /> : null}
      <MyBookingsClient rows={view} />
    </div>
  );
}
