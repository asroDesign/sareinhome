import Link from "next/link";
import type { Metadata } from "next";
import { db } from "@/db";
import { agencies } from "@/db/schema";
import { desc } from "drizzle-orm";
import { toFa } from "@/lib/format";
import { SITE_URL } from "@/lib/constants";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "لیست آژانس‌های املاک ایران",
  description: "مشاهده و ارتباط با آژانس‌های املاک تایید شده در سراسر ایران — بهترین مشاوران در املاک‌یاب.",
  alternates: { canonical: `${SITE_URL}/agencies` },
};

export default async function AgenciesPage() {
  const list = await db.select().from(agencies).orderBy(desc(agencies.rating));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6">
        <h1 className="ds-title text-base-content">آژانس‌های املاک</h1>
        <p className="mt-1 text-sm text-base-content/60">با معتبرترین آژانس‌های همکار املاک‌یاب آشنا شوید</p>
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {list.map((a) => (
          <Link key={a.id} href={`/agencies/${a.slug}`} className="card-hover overflow-hidden rounded-box shadow-md bg-base-100">
            <div className="relative h-32 bg-neutral">
              {a.coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={a.coverUrl} alt={a.name} className="h-full w-full object-cover" />
              ) : null}
            </div>
            <div className="relative -mt-8 px-5 pb-5">
              <div className="h-16 w-16 overflow-hidden rounded-box border-4 border-white bg-base-200 shadow">
                {a.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={a.logoUrl} alt={a.name} className="h-full w-full object-cover" />
                ) : (
                  <div className="grid h-full w-full place-items-center text-base-content/65"><Icon name="Buildings2" size={26} /></div>
                )}
              </div>
              <div className="mt-3 font-medium text-base-content">{a.name}</div>
              <div className="mt-1 flex items-center gap-2 text-xs text-base-content/60">
                <span className="inline-flex items-center gap-1"><Icon name="MapPin" size={13} /> {a.city}</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1"><Icon name="Star1" size={13} /> {toFa(a.rating.toFixed(1))} ({toFa(a.reviewsCount)})</span>
              </div>
              <p className="mt-2 line-clamp-2 text-xs leading-6 text-base-content/70">{a.about}</p>
              <div className="mt-3 flex items-center justify-between border-t border-base-300 pt-3 text-xs">
                <span className="rounded-field bg-success/10 px-2 py-1 font-medium text-success">{toFa(a.listingsCount)} آگهی فعال</span>
                <span className="text-primary hover:underline">مشاهده پروفایل <Icon name="ArrowLeft2" size={16} className="inline-block align-middle" /></span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
