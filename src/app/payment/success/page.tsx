import Link from "next/link";
import { db } from "@/db";
import { bookings, orders, packages, properties } from "@/db/schema";
import { eq } from "drizzle-orm";
import { formatPrice, toFa } from "@/lib/format";
import { getSessionUser } from "@/lib/auth";
import { SITE_URL } from "@/lib/constants";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function PaymentSuccess({ searchParams }: { searchParams: Promise<{ orderId?: string; bookingId?: string; authority?: string; status?: string }> }) {
  const sp = await searchParams;
  const orderId = Number(sp.orderId ?? 0);
  const bookingId = Number(sp.bookingId ?? 0);
  const authority = sp.authority ?? "";

  let order: typeof orders.$inferSelect | null = null;
  let pkg: typeof packages.$inferSelect | null = null;
  let booking: typeof bookings.$inferSelect | null = null;
  let propertyTitle: string | null = null;

  if (orderId) {
    // Verify (mock zarinpal)
    await fetch(`${process.env.APP_URL ?? SITE_URL}/api/payment/zarinpal?orderId=${orderId}&authority=${encodeURIComponent(authority)}`, { cache: "no-store" }).catch(() => {});
    const [o] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
    if (o) {
      order = o;
      if (o.packageId) {
        const [p] = await db.select().from(packages).where(eq(packages.id, o.packageId)).limit(1);
        pkg = p ?? null;
      }
    }
  }
  if (bookingId) {
    const [b] = await db.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
    const viewer = await getSessionUser();
    if (!b || !viewer?.isVerified || viewer.phone !== b.guestPhone) notFound();
    booking = b ?? null;
    if (b) {
      const [p] = await db.select({ title: properties.title }).from(properties).where(eq(properties.id, b.propertyId)).limit(1);
      propertyTitle = p?.title ?? null;
    }
  }
  const paymentFailed = Boolean((booking && booking.paymentStatus !== "paid") || (order && order.status !== "paid") || sp.status === "failed");

  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <div className={`rounded-3xl border p-10 text-center ${paymentFailed ? "border-error/30 bg-error/10" : "border-success/30 bg-gradient-to-br from-success to-secondary"}`}>
        <div className={`mx-auto grid h-20 w-20 place-items-center rounded-full text-4xl text-white shadow-lg ${paymentFailed ? "bg-error" : "bg-success"}`}>{paymentFailed ? "×" : "✓"}</div>
        <h1 className={`mt-6 text-2xl font-extrabold ${paymentFailed ? "text-error" : "text-success"}`}>{paymentFailed ? "پرداخت تکمیل نشد" : "پرداخت موفق!"}</h1>
        <p className="mt-2 text-sm text-base-content">{booking ? (paymentFailed ? "مبلغی ثبت نشده است. می‌توانید دوباره برای پرداخت اقدام کنید." : "رزرو شما قطعی شد.") : paymentFailed ? "مبلغی ثبت نشده و اشتراک آژانس فعال نشد." : order?.agencyId ? "پکیج آژانس شما با موفقیت فعال شد." : "پکیج شما با موفقیت فعال شد."}</p>

        {booking ? (
          <div className="mt-6 space-y-2 rounded-2xl bg-base-100 p-5 text-right text-sm text-base-content">
            <Row label="کد رزرو" value={`#${toFa(booking.id)}`} />
            {propertyTitle ? <Row label="اقامتگاه" value={propertyTitle} /> : null}
            <Row label="پرداخت آنلاین" value={formatPrice(booking.amountDueNow)} bold />
            {booking.remainingAtProperty > 0 ? <Row label="قابل پرداخت در اقامتگاه" value={formatPrice(booking.remainingAtProperty)} /> : null}
          </div>
        ) : null}

        {order ? (
          <div className="mt-6 space-y-2 rounded-2xl bg-base-100 p-5 text-right text-sm text-base-content">
            <Row label="شماره سفارش" value={`#${toFa(order.id)}`} />
            {pkg ? <Row label="پکیج" value={pkg.name} /> : null}
            <Row label="مبلغ اصلی" value={formatPrice(order.amount)} />
            {order.discountAmount > 0 ? <Row label="تخفیف" value={`- ${formatPrice(order.discountAmount)}`} /> : null}
            <Row label="مالیات" value={formatPrice(order.tax)} />
            <div className="my-2 border-t border-dashed border-base-300"></div>
            <Row label="پرداخت شده" value={formatPrice(order.finalAmount)} bold />
            {order.gatewayRefId ? <Row label="کد پیگیری زرین‌پال" value={order.gatewayRefId} /> : null}
          </div>
        ) : null}

        <div className="mt-6 flex justify-center gap-3">
          <Link href={order?.agencyId ? "/agency/subscription" : "/dashboard"} className="rounded-xl bg-success px-6 py-3 text-sm font-bold text-white hover:bg-success">
            {order?.agencyId ? "مشاهده اشتراک آژانس" : "پنل کاربری"}
          </Link>
          <Link href="/" className="rounded-xl border border-success/30 px-6 py-3 text-sm font-bold text-success hover:bg-success/10">
            صفحه اصلی
          </Link>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className="flex items-center justify-between text-xs">
      <span className="text-base-content/60">{label}</span>
      <span className={`font-num ${bold ? "text-lg font-extrabold text-success" : "font-semibold text-base-content"}`}>{value}</span>
    </div>
  );
}
