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
      <div className={`rounded-3xl border p-10 text-center ${paymentFailed ? "border-rose-200 bg-rose-50" : "border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50"}`}>
        <div className={`mx-auto grid h-20 w-20 place-items-center rounded-full text-4xl text-white shadow-lg ${paymentFailed ? "bg-rose-500" : "bg-emerald-500"}`}>{paymentFailed ? "×" : "✓"}</div>
        <h1 className={`mt-6 text-2xl font-extrabold ${paymentFailed ? "text-rose-800" : "text-emerald-800"}`}>{paymentFailed ? "پرداخت تکمیل نشد" : "پرداخت موفق!"}</h1>
        <p className="mt-2 text-sm text-slate-700">{booking ? (paymentFailed ? "مبلغی ثبت نشده است. می‌توانید دوباره برای پرداخت اقدام کنید." : "رزرو شما قطعی شد.") : paymentFailed ? "مبلغی ثبت نشده و اشتراک آژانس فعال نشد." : order?.agencyId ? "پکیج آژانس شما با موفقیت فعال شد." : "پکیج شما با موفقیت فعال شد."}</p>

        {booking ? (
          <div className="mt-6 space-y-2 rounded-2xl bg-white p-5 text-right text-sm text-slate-700">
            <Row label="کد رزرو" value={`#${toFa(booking.id)}`} />
            {propertyTitle ? <Row label="اقامتگاه" value={propertyTitle} /> : null}
            <Row label="پرداخت آنلاین" value={formatPrice(booking.amountDueNow)} bold />
            {booking.remainingAtProperty > 0 ? <Row label="قابل پرداخت در اقامتگاه" value={formatPrice(booking.remainingAtProperty)} /> : null}
          </div>
        ) : null}

        {order ? (
          <div className="mt-6 space-y-2 rounded-2xl bg-white p-5 text-right text-sm text-slate-700">
            <Row label="شماره سفارش" value={`#${toFa(order.id)}`} />
            {pkg ? <Row label="پکیج" value={pkg.name} /> : null}
            <Row label="مبلغ اصلی" value={formatPrice(order.amount)} />
            {order.discountAmount > 0 ? <Row label="تخفیف" value={`- ${formatPrice(order.discountAmount)}`} /> : null}
            <Row label="مالیات" value={formatPrice(order.tax)} />
            <div className="my-2 border-t border-dashed border-slate-200"></div>
            <Row label="پرداخت شده" value={formatPrice(order.finalAmount)} bold />
            {order.gatewayRefId ? <Row label="کد پیگیری زرین‌پال" value={order.gatewayRefId} /> : null}
          </div>
        ) : null}

        <div className="mt-6 flex justify-center gap-3">
          <Link href={order?.agencyId ? "/agency/subscription" : "/dashboard"} className="rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-700">
            {order?.agencyId ? "مشاهده اشتراک آژانس" : "پنل کاربری"}
          </Link>
          <Link href="/" className="rounded-xl border border-emerald-300 px-6 py-3 text-sm font-bold text-emerald-700 hover:bg-emerald-100">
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
      <span className="text-slate-500">{label}</span>
      <span className={`font-num ${bold ? "text-lg font-extrabold text-emerald-700" : "font-semibold text-slate-800"}`}>{value}</span>
    </div>
  );
}
