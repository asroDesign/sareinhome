import Link from "next/link";
import type { Metadata } from "next";
import { db } from "@/db";
import { categories, cities, properties } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { formatPrice, toFa } from "@/lib/format";
import { formatJalali } from "@/lib/jalali";
import { getSessionUser } from "@/lib/auth";
import { Icon } from "@/components/Icon";
import { propertyHref } from "@/lib/property-url";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "آگهی‌های من", robots: { index: false } };

export default async function MyListingsPage() {
  const user = (await getSessionUser())!;
  const rows = await db
    .select({
      p: properties, catName: categories.name, dealType: categories.dealType,
      cityName: cities.name,
    })
    .from(properties)
    .innerJoin(categories, eq(properties.categoryId, categories.id))
    .leftJoin(cities, eq(properties.cityId, cities.id))
    .where(eq(properties.userId, user.id))
    .orderBy(desc(properties.createdAt));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-base-content">
            <Icon name="ClipboardText" size={26} color="#059669" variant="Bold" />
            آگهی‌های من
          </h1>
          <p className="mt-1 text-sm text-base-content/60">مدیریت آگهی‌های ثبت شده توسط شما</p>
        </div>
        <Link href="/submit" className="flex items-center gap-2 rounded-xl bg-success px-4 py-2 text-sm font-bold text-white hover:bg-success">
          <Icon name="Add" size={16} color="white" />
          ثبت آگهی جدید
        </Link>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-base-300 bg-base-100 p-12 text-center">
          <Icon name="EmptyWallet" size={48} color="#94a3b8" />
          <div className="mt-4 font-bold text-base-content">هنوز آگهی‌ای ثبت نکرده‌اید</div>
          <p className="mt-1 text-xs text-base-content/60">اولین آگهی خود را ثبت کنید</p>
          <Link href="/submit" className="mt-4 inline-block rounded-lg bg-success px-4 py-2 text-sm font-bold text-white">شروع کنید</Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {rows.map(({ p, catName, cityName }) => (
            <div key={p.id} className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 transition hover:shadow-md">
              <div className="relative aspect-video bg-base-200">
                {p.coverImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.coverImage} alt={p.title} className="h-full w-full object-cover" />
                ) : null}
                <div className="absolute top-2 right-2">
                  {p.status === "published" ? (
                    <span className="badge badge-success badge-sm gap-1"><Icon name="TickCircle" size={12} /> منتشر</span>
                  ) : p.status === "pending" ? (
                    <span className="badge badge-warning gap-1 border-0 px-2 py-2 text-[10px] font-bold"><Icon name="Clock" size={12} />در انتظار</span>
                  ) : (
                    <span className="rounded-md bg-neutral px-2 py-1 text-[10px] font-bold text-white">{p.status}</span>
                  )}
                </div>
              </div>
              <div className="p-4">
                <div className="text-[10px] text-base-content/60">{catName} • {cityName ?? "—"}</div>
                <div className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm font-bold text-base-content">{p.title}</div>
                <div className="mt-2 font-bold text-success font-num">{formatPrice(p.price)}</div>
                <div className="mt-3 flex items-center justify-between border-t border-base-300 pt-3 text-[11px] text-base-content/60">
                  <span className="flex items-center gap-1">
                    <Icon name="Eye" size={12} color="#94a3b8" /> {toFa(p.views)}
                  </span>
                  <span>{p.expiresAt ? `تا ${formatJalali(p.expiresAt)}` : ""}</span>
                </div>
                <div className="mt-3 flex gap-2">
                  <Link href={propertyHref(p.slug)} className="flex-1 rounded-lg bg-base-200 py-1.5 text-center text-[11px] font-bold text-base-content hover:bg-base-300">مشاهده</Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
