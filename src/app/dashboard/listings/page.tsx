import { PageHeader } from "@/components/ui";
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
        <PageHeader title="آگهی‌های من" icon="ClipboardText" subtitle="مدیریت آگهی‌های ثبت شده توسط شما" />
        <Link href="/submit" className="btn btn-primary">
          <Icon name="Add" size={16} color="white" />
          ثبت آگهی جدید
        </Link>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-box border border-dashed border-base-300 bg-base-100 p-12 text-center">
          <Icon name="EmptyWallet" size={48} color="#94a3b8" />
          <div className="mt-4 font-medium text-base-content">هنوز آگهی‌ای ثبت نکرده‌اید</div>
          <p className="mt-1 text-xs text-base-content/60">اولین آگهی خود را ثبت کنید</p>
          <Link href="/submit" className="btn btn-primary mt-4">شروع کنید</Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {rows.map(({ p, catName, cityName }) => (
            <div key={p.id} className="overflow-hidden rounded-box shadow-md bg-base-100 transition ">
              <div className="relative aspect-video bg-base-200">
                {p.coverImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.coverImage} alt={p.title} className="h-full w-full object-cover" />
                ) : null}
                <div className="absolute top-2 right-2">
                  {p.status === "published" ? (
                    <span className="badge badge-soft badge-success badge-sm gap-1"><Icon name="TickCircle" size={12} /> منتشر</span>
                  ) : p.status === "pending" ? (
                    <span className="badge badge-soft badge-warning gap-1 border-0 px-2 py-2 text-2xs font-medium"><Icon name="Clock" size={12} />در انتظار</span>
                  ) : (
                    <span className="rounded-field bg-neutral px-2 py-1 text-2xs font-medium text-white">{p.status}</span>
                  )}
                </div>
              </div>
              <div className="p-4">
                <div className="text-2xs text-base-content/60">{catName} • {cityName ?? "—"}</div>
                <div className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm font-medium text-base-content">{p.title}</div>
                <div className="mt-2 font-medium text-base-content font-num">{formatPrice(p.price)}</div>
                <div className="mt-3 flex items-center justify-between border-t border-base-300 pt-3 text-xs text-base-content/60">
                  <span className="flex items-center gap-1">
                    <Icon name="Eye" size={12} color="#94a3b8" /> {toFa(p.views)}
                  </span>
                  <span>{p.expiresAt ? `تا ${formatJalali(p.expiresAt)}` : ""}</span>
                </div>
                <div className="mt-3 flex gap-2">
                  <Link href={propertyHref(p.slug)} className="btn btn-secondary btn-soft btn-sm flex-1">مشاهده</Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
