import Link from "next/link";
import type { Metadata } from "next";
import { db } from "@/db";
import { bookings, categories, inquiries, properties } from "@/db/schema";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { formatPrice, toFa } from "@/lib/format";
import { formatJalali } from "@/lib/jalali";
import { getSessionUser } from "@/lib/auth";
import { PushToggle } from "@/components/PushToggle";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "پنل میزبان", robots: { index: false } };

export default async function HostHome() {
  const user = (await getSessionUser())!;

  const myProps = await db
    .select({
      id: properties.id, slug: properties.slug, title: properties.title,
      cover: properties.coverImage, price: properties.dailyPrice,
      views: properties.views, commissionRate: properties.bookingCommissionRate,
    })
    .from(properties)
    .innerJoin(categories, eq(properties.categoryId, categories.id))
    .where(and(eq(categories.dealType, "daily"), user.role === "admin" ? undefined as never : eq(properties.userId, user.id)))
    .orderBy(desc(properties.createdAt))
    .limit(20);

  const propertyIds = myProps.map((p) => p.id);
  const recentBookings = propertyIds.length
    ? await db.select().from(bookings).where(inArray(bookings.propertyId, propertyIds)).orderBy(desc(bookings.createdAt)).limit(10)
    : [];
  const openInquiries = await db.select().from(inquiries).orderBy(desc(inquiries.createdAt)).limit(6);

  const [statsRow] = await db.execute<{
    totalRevenue: number; totalCommission: number; totalBookings: number;
  }>(sql`
    select
      coalesce(sum(total)::bigint::int, 0) as "totalRevenue",
      coalesce(sum(commission)::bigint::int, 0) as "totalCommission",
      count(*)::int as "totalBookings"
    from bookings ${propertyIds.length ? sql`where ${inArray(bookings.propertyId, propertyIds)}` : sql`where false`}
  `).then((r) => r.rows);

  const [balRow] = await db.execute<{ bal: number | null }>(sql`
    select coalesce(sum(case when kind = 'withdraw' then -amount else amount end), 0)::bigint::int as bal
    from wallet_transactions where user_id = ${user.id}
  `).then((r) => r.rows);
  const balance = balRow?.bal ?? 0;

  return (
    <div className="space-y-6 pb-8">
      <section className="relative isolate overflow-hidden rounded-[2rem] bg-[#163c34] px-6 py-7 text-white shadow-xl shadow-emerald-950/10 sm:px-9 sm:py-9">
        <div className="absolute -left-14 -top-20 -z-10 h-64 w-64 rounded-full border border-white/10" />
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div><div className="text-xs font-bold text-emerald-200">پیشخوان میزبان</div><h1 className="mt-3 text-2xl font-black sm:text-3xl">سلام {user.name}</h1><p className="mt-2 max-w-xl text-sm leading-7 text-emerald-50/75">اقامتگاه‌ها، رزروهای تازه و وضعیت درآمدتان را مدیریت کنید.</p></div>
          <div className="flex flex-wrap gap-2"><Link href="/submit" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-white px-4 text-xs font-extrabold text-emerald-950 transition hover:bg-emerald-50">ثبت اقامتگاه <span className="mr-2 text-lg">+</span></Link><Link href="/host/calendar" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-white/20 bg-white/5 px-4 text-xs font-bold text-white transition hover:bg-white/10">تقویم قیمت‌گذاری</Link></div>
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard l="اقامتگاه‌ها" v={toFa(myProps.length)} hint="آگهی‌های روزانه" />
        <StatCard l="رزروها" v={toFa(statsRow?.totalBookings ?? 0)} hint="همه درخواست‌ها" />
        <StatCard l="درآمد اقامتگاه‌ها" v={formatPrice(statsRow?.totalRevenue ?? 0)} hint="مجموع رزروها" />
        <StatCard l="کمیسیون ثبت‌شده" v={formatPrice(statsRow?.totalCommission ?? 0)} hint="سهم سامانه" />
        <Link href="/host/wallet" className="group rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-emerald-950/5"><div className="text-xs font-bold text-emerald-800">کیف پول میزبان</div><div className="mt-4 truncate text-xl font-black text-emerald-950 font-num">{formatPrice(balance)}</div><div className="mt-2 text-[10px] text-emerald-700">مشاهده گردش مالی ←</div></Link>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(300px,.8fr)]">
        <div className="space-y-6">
          <Panel title="اقامتگاه‌های من" subtitle="آگهی‌های فعال اجاره روزانه">
            {myProps.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-9 text-center">
                <div className="text-sm font-bold text-slate-800">هنوز اقامتگاهی ثبت نکرده‌اید</div><p className="mt-2 text-xs leading-6 text-slate-500">اولین آگهی خود را اضافه کنید تا آماده دریافت رزرو شود.</p><Link href="/submit" className="mt-4 inline-flex rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white">ثبت اولین اقامتگاه</Link>
              </div>
            ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                {myProps.map((p) => (
                  <Link key={p.id} href={`/host/calendar?propertyId=${p.id}`} className="group flex gap-3 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2.5 transition hover:border-emerald-300 hover:shadow-md">
                    <div className="h-24 w-28 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                      {p.cover ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.cover} alt={p.title} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="line-clamp-2 text-xs font-extrabold leading-5 text-slate-800">{p.title}</div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
                        <span>{toFa(p.views)} بازدید</span>
                        {p.commissionRate ? <span className="rounded-md bg-amber-50 px-1.5 py-0.5 font-bold text-amber-700">کمیسیون {toFa(p.commissionRate)}٪</span> : null}
                      </div>
                      <div className="mt-1 text-xs font-bold text-emerald-700 font-num">{formatPrice(p.price)}/شب</div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </Panel>

          <Panel title="رزروهای اخیر" subtitle="آخرین درخواست‌های مهمانان">
            {recentBookings.length === 0 ? (
              <div className="rounded-xl bg-slate-50 px-4 py-8 text-center text-xs text-slate-500">رزروی برای نمایش وجود ندارد.</div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-100">
                <table className="w-full min-w-[600px] text-right text-xs">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="p-2 font-bold">مهمان</th>
                      <th className="p-2 font-bold">ورود/خروج</th>
                      <th className="p-2 font-bold">شب</th>
                      <th className="p-2 font-bold">سهم شما</th>
                      <th className="p-2 font-bold">وضعیت</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recentBookings.map((b) => (
                      <tr key={b.id} className="hover:bg-slate-50">
                        <td className="p-3 font-bold text-slate-800">{b.guestName}</td>
                        <td className="p-3 text-[10px] text-slate-500">{formatJalali(b.checkIn)} تا {formatJalali(b.checkOut)}</td>
                        <td className="p-3 font-num">{toFa(b.nights)}</td>
                        <td className="p-3 font-bold text-emerald-800 font-num">{formatPrice(b.hostShare)}</td>
                        <td className="p-3">
                          <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${b.status === "confirmed" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                            {b.status === "confirmed" ? "تایید" : b.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </div>

        <div className="space-y-4">
          <PushToggle />
          <Panel title="استعلام‌های اخیر" subtitle="درخواست‌های قیمت‌گیری">
          {openInquiries.length === 0 ? <div className="rounded-xl bg-slate-50 px-4 py-7 text-center text-xs text-slate-500">استعلامی برای نمایش وجود ندارد.</div> : null}
          {openInquiries.map((i) => (
            <Link key={i.id} href={`/host/inquiries/${i.id}`} className="block border-b border-slate-100 py-2 text-xs hover:bg-slate-50">
              <div className="font-bold text-slate-800">{i.requesterName} — {toFa(i.guests)} نفر</div>
              <div className="text-[10px] text-slate-500 font-num">{formatJalali(i.checkIn)} تا {formatJalali(i.checkOut)}</div>
              {i.budget ? <div className="mt-0.5 text-emerald-700 font-bold font-num">بودجه: {formatPrice(i.budget)}</div> : null}
            </Link>
          ))}
        </Panel>
        </div>
      </div>
    </div>
  );
}

function StatCard({ l, v, hint }: { l: string; v: string; hint: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between gap-2"><span className="text-xs font-bold text-slate-500">{l}</span><span className="h-2 w-2 rounded-full bg-emerald-500" /></div>
      <div className="mt-4 truncate text-xl font-black text-slate-900 font-num">{v}</div>
      <div className="mt-2 text-[10px] text-slate-400">{hint}</div>
    </div>
  );
}

function Panel({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-4 border-b border-slate-100 pb-3"><div className="font-extrabold text-slate-900">{title}</div><p className="mt-1 text-[10px] text-slate-400">{subtitle}</p></div>
      {children}
    </section>
  );
}
