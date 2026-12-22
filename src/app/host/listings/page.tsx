import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/db";
import { categories, cities, properties } from "@/db/schema";
import { and, desc, eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { Icon } from "@/components/Icon";
import { formatPrice, toFa } from "@/lib/format";
import { propertyHref } from "@/lib/property-url";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "اقامتگاه‌های من", robots: { index: false } };

export default async function HostListingsPage() {
  const user = (await getSessionUser())!;
  const rows = await db
    .select({
      p: properties, catName: categories.name, cityName: cities.name,
    })
    .from(properties)
    .innerJoin(categories, eq(properties.categoryId, categories.id))
    .leftJoin(cities, eq(properties.cityId, cities.id))
    .where(and(eq(categories.dealType, "daily"), user.role === "admin" ? undefined as never : eq(properties.userId, user.id)))
    .orderBy(desc(properties.createdAt));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-base-content">
            <Icon name="House2" size={26} color="#d97706" variant="Bold" />
            اقامتگاه‌های من
          </h1>
          <p className="mt-1 text-sm text-base-content/60">مدیریت اقامتگاه‌های اجاره روزانه</p>
        </div>
        <Link href="/submit" className="flex items-center gap-2 rounded-xl bg-warning px-4 py-2 text-sm font-bold text-white hover:bg-warning">
          <Icon name="Add" size={16} color="white" />
          ثبت اقامتگاه جدید
        </Link>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-base-300 bg-base-100 p-12 text-center">
          <Icon name="House2" size={56} color="#cbd5e1" />
          <div className="mt-4 font-bold text-base-content">هنوز اقامتگاهی ثبت نشده</div>
          <Link href="/submit" className="mt-4 inline-block rounded-lg bg-warning px-4 py-2 text-sm font-bold text-white">شروع کنید</Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {rows.map(({ p, catName, cityName }) => (
            <div key={p.id} className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 transition hover:shadow-md">
              <div className="relative aspect-video bg-base-200">
                {p.coverImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.coverImage} alt="" className="h-full w-full object-cover" />
                ) : null}
              </div>
              <div className="p-4">
                <div className="text-[10px] text-base-content/60">{catName} • {cityName ?? "—"}</div>
                <div className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm font-bold text-base-content">{p.title}</div>
                <div className="mt-2 font-bold text-success font-num">{formatPrice(p.dailyPrice)}/شب</div>
                <div className="mt-3 flex flex-wrap gap-1 text-[10px]">
                  {p.bookingCommissionRate ? <span className="rounded-md bg-warning/10 px-2 py-0.5 font-bold text-warning font-num">کمیسیون {toFa(p.bookingCommissionRate)}٪</span> : null}
                  {p.maxGuests ? <span className="inline-flex items-center gap-1 rounded-md bg-base-200 px-2 py-1 text-base-content/70 font-num"><Icon name="People" size={13} /> {toFa(p.maxGuests)}</span> : null}
                  {p.maxCars ? <span className="inline-flex items-center gap-1 rounded-md bg-base-200 px-2 py-1 text-base-content/70 font-num"><Icon name="Car" size={13} /> {toFa(p.maxCars)}</span> : null}
                </div>
                <div className="mt-3 flex gap-2">
                  <Link href={`/host/calendar?propertyId=${p.id}`} className="btn btn-primary btn-sm flex-1"><Icon name="Calendar1" size={14} /> تقویم</Link>
                  <Link href={propertyHref(p.slug)} className="btn btn-ghost btn-sm flex-1">مشاهده</Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
