import Link from "next/link";
import type { Metadata } from "next";
import { db } from "@/db";
import { properties } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { formatPrice, toFa } from "@/lib/format";
import { getSessionUser } from "@/lib/auth";
import { formatJalali } from "@/lib/jalali";
import { propertyHref } from "@/lib/property-url";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "پنل کاربری", robots: { index: false } };

export default async function DashboardHome() {
  const user = (await getSessionUser())!;
  const myProps = await db.select().from(properties).where(eq(properties.userId, user.id)).orderBy(desc(properties.createdAt)).limit(10);
  const [{ c }] = await db.execute<{ c: number }>(sql`select count(*)::int as c from properties`).then((r) => r.rows);

  return (
    <div className="space-y-6 pb-6">
      <section className="relative isolate overflow-hidden rounded-[2rem] bg-[#123b35] px-6 py-7 text-white shadow-xl shadow-emerald-950/10 sm:px-9 sm:py-9">
        <div className="absolute -left-12 -top-20 -z-10 h-64 w-64 rounded-full border border-white/10" />
        <div className="absolute -left-2 -top-10 -z-10 h-44 w-44 rounded-full border border-white/10" />
        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <div className="text-xs font-semibold text-emerald-200">پیشخوان املاک‌یاب</div>
            <h1 className="mt-3 text-2xl font-black sm:text-3xl">خوش آمدید، {user.name}</h1>
            <p className="mt-2 max-w-xl text-sm leading-7 text-emerald-50/75">آگهی‌ها و فعالیت‌های حساب خود را از اینجا دنبال کنید.</p>
          </div>
          <Link href="/submit" className="inline-flex min-h-12 items-center justify-center rounded-xl bg-white px-5 text-sm font-extrabold text-emerald-900 transition hover:bg-emerald-50">ثبت آگهی جدید <span className="mr-2 text-lg">+</span></Link>
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { l: "آگهی‌های شما", v: myProps.length, href: "/dashboard/listings", hint: "مدیریت و ویرایش" },
          { l: "بازدید آگهی‌ها", v: myProps.reduce((s, p) => s + (p.views ?? 0), 0), href: "/dashboard/listings", hint: "مجموع بازدیدها" },
          { l: "علاقه‌مندی‌ها", v: myProps.reduce((s, p) => s + (p.favoritesCount ?? 0), 0), href: "/dashboard/favorites", hint: "ذخیره‌شده توسط کاربران" },
          { l: "آگهی‌های سایت", v: c, href: "/properties", hint: "جستجو در بازار" },
        ].map((s) => (
          <Link key={s.l} href={s.href} className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-950/5">
            <div className="flex items-center justify-between"><span className="text-xs font-bold text-slate-500">{s.l}</span><span className="h-2 w-2 rounded-full bg-emerald-500" /></div>
            <div className="mt-4 text-3xl font-black tracking-tight text-slate-900 font-num">{toFa(s.v)}</div>
            <div className="mt-2 text-[11px] text-slate-400 group-hover:text-emerald-700">{s.hint}</div>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,.8fr)]">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
            <div><h2 className="font-extrabold text-slate-900">آگهی‌های من</h2><p className="mt-1 text-xs text-slate-500">آخرین وضعیت آگهی‌های ثبت‌شده</p></div>
            <Link href="/dashboard/listings" className="text-xs font-bold text-emerald-700 hover:underline">همه آگهی‌ها ←</Link>
          </div>
          {myProps.length === 0 ? (
            <div className="p-8 sm:p-12"><div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center"><div className="text-sm font-bold text-slate-800">هنوز آگهی‌ای ثبت نکرده‌اید</div><p className="mt-2 text-xs leading-6 text-slate-500">با ثبت آگهی، ملک خود را در معرض دید متقاضیان قرار دهید.</p><Link href="/submit" className="mt-4 inline-flex rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white">شروع ثبت آگهی</Link></div></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-right text-xs">
                <thead className="bg-slate-50/80"><tr>{["عنوان", "قیمت", "وضعیت", "اعتبار تا", "بازدید"].map((label) => <th key={label} className="px-5 py-3 font-bold text-slate-500">{label}</th>)}</tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {myProps.map((p) => (
                    <tr key={p.id} className="transition hover:bg-emerald-50/30">
                      <td className="max-w-64 px-5 py-4"><Link href={propertyHref(p.slug)} className="line-clamp-1 font-bold text-slate-800 hover:text-emerald-700">{p.title}</Link></td>
                      <td className="whitespace-nowrap px-5 py-4 font-bold text-emerald-800 font-num">{formatPrice(p.price)}</td>
                      <td className="px-5 py-4"><span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-bold ${p.status === "published" ? "bg-emerald-50 text-emerald-700" : p.status === "archived" ? "bg-slate-100 text-slate-600" : "bg-amber-50 text-amber-700"}`}>{p.status === "published" ? "منتشر شده" : p.status === "archived" ? "آرشیو" : "در انتظار"}</span></td>
                      <td className="whitespace-nowrap px-5 py-4 text-slate-500">{p.expiresAt ? formatJalali(p.expiresAt) : "—"}</td>
                      <td className="px-5 py-4 text-slate-600 font-num">{toFa(p.views)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <aside className="space-y-4">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="font-extrabold text-slate-900">دسترسی سریع</h2>
            <div className="mt-4 grid gap-2">
              {[
                ["رزروهای من", "/dashboard/bookings", "پیگیری وضعیت اقامت"],
                ["استعلام‌های من", "/dashboard/inquiries", "پیشنهادهای میزبان‌ها"],
                ["کیف پول", "/dashboard/wallet", "تراکنش‌ها و موجودی"],
                ["تنظیمات حساب", "/dashboard/settings", "اطلاعات و امنیت حساب"],
              ].map(([label, href, hint]) => <Link key={href} href={href} className="group flex items-center justify-between rounded-xl border border-slate-100 px-3.5 py-3 transition hover:border-emerald-200 hover:bg-emerald-50/50"><span><span className="block text-xs font-bold text-slate-800">{label}</span><span className="mt-1 block text-[10px] text-slate-400">{hint}</span></span><span className="text-slate-300 transition group-hover:-translate-x-1 group-hover:text-emerald-700">←</span></Link>)}
            </div>
          </section>
          {user.role === "user" ? <section className="rounded-2xl bg-amber-50 p-5 ring-1 ring-amber-200/70"><div className="text-[10px] font-bold tracking-wide text-amber-700">ویژه‌ی مالکان اقامتگاه</div><h2 className="mt-2 text-base font-extrabold text-amber-950">میزبانی را شروع کنید</h2><p className="mt-2 text-xs leading-6 text-amber-900/75">درخواست پنل میزبانی بفرستید و اقامتگاه روزانه‌ی خود را مدیریت کنید.</p><Link href="/host/request" className="mt-4 inline-flex rounded-xl bg-amber-700 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-amber-800">درخواست میزبانی</Link></section> : null}
        </aside>
      </div>
    </div>
  );
}
