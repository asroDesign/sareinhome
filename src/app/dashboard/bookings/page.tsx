import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/db";
import { bookings, properties } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { Icon } from "@/components/Icon";
import { toFa, formatPrice } from "@/lib/format";
import { formatJalali } from "@/lib/jalali";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "رزروهای من", robots: { index: false } };

export default async function MyBookingsPage() {
  const user = (await getSessionUser())!;
  const rows = await db
    .select({ b: bookings, propTitle: properties.title, propSlug: properties.slug, propCover: properties.coverImage })
    .from(bookings)
    .leftJoin(properties, eq(bookings.propertyId, properties.id))
    .where(eq(bookings.guestPhone, user.phone))
    .orderBy(desc(bookings.createdAt));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
          <Icon name="Calendar1" size={26} color="#059669" variant="Bold" />
          رزروهای من
        </h1>
        <p className="mt-1 text-sm text-slate-500">{toFa(rows.length)} رزرو ثبت شده</p>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-16 text-center">
          <Icon name="Calendar1" size={56} color="#cbd5e1" />
          <div className="mt-4 font-bold text-slate-800">هنوز رزروی ثبت نکرده‌اید</div>
          <Link href="/daily" className="mt-4 inline-block rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white">اقامتگاه‌های اجاره روزانه</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map(({ b, propTitle, propSlug, propCover }) => (
            <div key={b.id} className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-start gap-3">
                <div className="h-20 w-24 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                  {propCover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={propCover} alt="" className="h-full w-full object-cover" />
                  ) : null}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] text-slate-500">کد رزرو: #{toFa(b.id)}</div>
                  {propSlug ? (
                    <Link href={`/properties/${propSlug}`} className="line-clamp-1 text-sm font-bold text-slate-800 hover:text-emerald-700">{propTitle}</Link>
                  ) : <span className="text-sm text-slate-500">—</span>}
                  <div className="mt-2 flex flex-wrap gap-2 text-[11px]">
                    <span className="rounded-md bg-slate-100 px-2 py-1 text-slate-700 font-num">📅 {formatJalali(b.checkIn)} → {formatJalali(b.checkOut)}</span>
                    <span className="rounded-md bg-slate-100 px-2 py-1 text-slate-700 font-num">🌙 {toFa(b.nights)} شب</span>
                    <span className="rounded-md bg-slate-100 px-2 py-1 text-slate-700 font-num">👥 {toFa(b.guestCount)} نفر</span>
                    {b.carCount > 0 ? <span className="rounded-md bg-slate-100 px-2 py-1 text-slate-700 font-num">🚗 {toFa(b.carCount)}</span> : null}
                  </div>
                </div>
                <div className="text-left">
                  <div className="text-lg font-extrabold text-emerald-700 font-num">{formatPrice(b.total)}</div>
                  <div className="mt-2">
                    {b.status === "confirmed" ? (
                      <span className="rounded-md bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700">✓ تایید</span>
                    ) : b.status === "cancelled" ? (
                      <span className="rounded-md bg-rose-50 px-2 py-1 text-[10px] font-bold text-rose-700">لغو شده</span>
                    ) : (
                      <span className="rounded-md bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-700">{b.status}</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
