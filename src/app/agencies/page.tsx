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
        <h1 className="text-2xl font-extrabold text-slate-900">آژانس‌های املاک</h1>
        <p className="mt-1 text-sm text-slate-500">با معتبرترین آژانس‌های همکار املاک‌یاب آشنا شوید</p>
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {list.map((a) => (
          <Link key={a.id} href={`/agencies/${a.slug}`} className="card-hover overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="relative h-32 bg-gradient-to-l from-emerald-100 to-teal-100">
              {a.coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={a.coverUrl} alt={a.name} className="h-full w-full object-cover" />
              ) : null}
            </div>
            <div className="relative -mt-8 px-5 pb-5">
              <div className="h-16 w-16 overflow-hidden rounded-2xl border-4 border-white bg-slate-100 shadow">
                {a.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={a.logoUrl} alt={a.name} className="h-full w-full object-cover" />
                ) : (
                  <div className="grid h-full w-full place-items-center text-slate-400"><Icon name="Buildings2" size={26} /></div>
                )}
              </div>
              <div className="mt-3 font-bold text-slate-900">{a.name}</div>
              <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1"><Icon name="MapPin" size={13} /> {a.city}</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1"><Icon name="Star1" size={13} /> {toFa(a.rating.toFixed(1))} ({toFa(a.reviewsCount)})</span>
              </div>
              <p className="mt-2 line-clamp-2 text-xs leading-6 text-slate-600">{a.about}</p>
              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                <span className="rounded-lg bg-emerald-50 px-2 py-1 font-bold text-emerald-700">{toFa(a.listingsCount)} آگهی فعال</span>
                <span className="text-emerald-700 hover:underline">مشاهده پروفایل ←</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
