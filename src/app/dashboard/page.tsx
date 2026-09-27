import Link from "next/link";
import type { Metadata } from "next";
import { db } from "@/db";
import { properties } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { formatPrice, toFa } from "@/lib/format";
import { getSessionUser } from "@/lib/auth";
import { formatJalali } from "@/lib/jalali";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "پنل کاربری", robots: { index: false } };

export default async function DashboardHome() {
  const user = (await getSessionUser())!;
  const myProps = await db.select().from(properties).where(eq(properties.userId, user.id)).orderBy(desc(properties.createdAt)).limit(10);
  const [{ c }] = await db.execute<{ c: number }>(sql`select count(*)::int as c from properties`).then((r) => r.rows);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">سلام {user.name} 👋</h1>
          <p className="text-sm text-slate-500">مدیریت آگهی‌ها و فعالیت‌های شما در املاک‌یاب</p>
        </div>
        <Link href="/submit" className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700">+ ثبت آگهی</Link>
      </div>

      <div className="grid gap-3 md:grid-cols-4">
        {[
          { l: "آگهی‌های شما", v: myProps.length, i: "📋", color: "from-emerald-500 to-teal-600" },
          { l: "کل آگهی‌های سایت", v: c, i: "🏠", color: "from-indigo-500 to-purple-600" },
          { l: "بازدید کل", v: myProps.reduce((s, p) => s + (p.views ?? 0), 0), i: "👁️", color: "from-amber-500 to-orange-600" },
          { l: "علاقه‌مندی", v: myProps.reduce((s, p) => s + (p.favoritesCount ?? 0), 0), i: "❤️", color: "from-rose-500 to-pink-600" },
        ].map((s) => (
          <div key={s.l} className={`rounded-2xl bg-gradient-to-br ${s.color} p-4 text-white`}>
            <div className="flex items-center justify-between">
              <span className="text-2xl">{s.i}</span>
              <span className="text-xs opacity-80">{s.l}</span>
            </div>
            <div className="mt-3 text-xl font-extrabold font-num">{toFa(s.v)}</div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-bold text-slate-900">آگهی‌های من</h2>
          <Link href="/submit" className="text-xs font-bold text-emerald-700 hover:underline">+ ثبت جدید</Link>
        </div>
        {myProps.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
            هنوز آگهی‌ای ثبت نکرده‌اید. <Link href="/submit" className="text-emerald-700 hover:underline">همین حالا ثبت کنید</Link>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-100">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50">
                <tr>
                  <th className="p-3 font-bold text-slate-600">عنوان</th>
                  <th className="p-3 font-bold text-slate-600">قیمت</th>
                  <th className="p-3 font-bold text-slate-600">وضعیت</th>
                  <th className="p-3 font-bold text-slate-600">اعتبار تا</th>
                  <th className="p-3 font-bold text-slate-600">بازدید</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {myProps.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="p-3">
                      <Link href={`/properties/${p.slug}`} className="line-clamp-1 font-bold text-slate-800 hover:text-emerald-700">{p.title}</Link>
                    </td>
                    <td className="p-3 font-bold text-emerald-700 font-num">{formatPrice(p.price)}</td>
                    <td className="p-3">
                      <span className={`rounded-md px-2 py-1 ${p.status === "published" ? "bg-emerald-50 text-emerald-700" : p.status === "archived" ? "bg-slate-100 text-slate-600" : "bg-amber-50 text-amber-700"}`}>
                        {p.status === "published" ? "منتشر شده" : p.status === "archived" ? "آرشیو" : "در انتظار"}
                      </span>
                    </td>
                    <td className="p-3 text-slate-500 text-[11px]">{p.expiresAt ? formatJalali(p.expiresAt) : "—"}</td>
                    <td className="p-3 text-slate-500 font-num">{toFa(p.views)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {user.role === "user" ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center">
          <div className="text-4xl">🏖️</div>
          <div className="mt-3 text-lg font-bold text-amber-900">می‌خواهید اقامتگاه اجاره روزانه ثبت کنید؟</div>
          <p className="mt-1 text-sm text-amber-800">پنل میزبانی نیاز به تایید مدیر دارد. درخواست خود را همین حالا ارسال کنید.</p>
          <Link href="/host/request" className="mt-4 inline-block rounded-xl bg-amber-600 px-5 py-2.5 text-sm font-bold text-white">📩 ارسال درخواست میزبانی</Link>
        </div>
      ) : null}
    </div>
  );
}
