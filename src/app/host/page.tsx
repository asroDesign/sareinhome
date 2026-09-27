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
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">🏖️ سلام {user.name}</h1>
          <p className="mt-1 text-sm text-slate-500">مدیریت اقامتگاه‌ها، رزروها، درآمد و کیف پول</p>
        </div>
        <div className="flex gap-2">
          <Link href="/submit" className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700">+ ثبت اقامتگاه</Link>
          <Link href="/host/calendar" className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700">📆 تقویم قیمت‌گذاری</Link>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-5">
        <StatCard i="🏠" l="اقامتگاه‌ها" v={toFa(myProps.length)} color="from-emerald-500 to-teal-600" />
        <StatCard i="📅" l="رزروها" v={toFa(statsRow?.totalBookings ?? 0)} color="from-indigo-500 to-purple-600" />
        <StatCard i="💰" l="درآمد کل" v={formatPrice(statsRow?.totalRevenue ?? 0)} color="from-amber-500 to-orange-600" />
        <StatCard i="💸" l="کمیسیون سیستم" v={formatPrice(statsRow?.totalCommission ?? 0)} color="from-rose-500 to-pink-600" />
        <StatCard i="👛" l="کیف پول من" v={formatPrice(balance)} color="from-cyan-500 to-blue-600" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Panel title="🏖️ اقامتگاه‌های من">
            {myProps.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
                هنوز اقامتگاهی ثبت نکرده‌اید. <Link href="/submit" className="text-emerald-700 hover:underline">همین حالا شروع کنید</Link>
              </div>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {myProps.map((p) => (
                  <Link key={p.id} href={`/host/calendar?propertyId=${p.id}`} className="card-hover flex gap-3 overflow-hidden rounded-xl border border-slate-100 bg-white p-2 hover:border-emerald-300">
                    <div className="h-20 w-24 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                      {p.cover ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.cover} alt="" className="h-full w-full object-cover" />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="line-clamp-2 text-xs font-bold text-slate-800">{p.title}</div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
                        <span>👁 {toFa(p.views)}</span>
                        {p.commissionRate ? <span className="rounded-md bg-amber-50 px-1.5 py-0.5 font-bold text-amber-700">کمیسیون {toFa(p.commissionRate)}٪</span> : null}
                      </div>
                      <div className="mt-1 text-xs font-bold text-emerald-700 font-num">{formatPrice(p.price)}/شب</div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </Panel>

          <Panel title="📅 رزروهای اخیر">
            {recentBookings.length === 0 ? (
              <div className="text-center text-xs text-slate-500">رزروی ثبت نشده.</div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-slate-100">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-50 text-slate-600">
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
                        <td className="p-2 font-bold text-slate-800">{b.guestName}</td>
                        <td className="p-2 text-[10px] text-slate-500">{formatJalali(b.checkIn)} تا {formatJalali(b.checkOut)}</td>
                        <td className="p-2 font-num">{toFa(b.nights)}</td>
                        <td className="p-2 font-bold text-emerald-700 font-num">{formatPrice(b.hostShare)}</td>
                        <td className="p-2">
                          <span className={`rounded-md px-2 py-0.5 ${b.status === "confirmed" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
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
          <Panel title="🎯 استعلام‌های اخیر">
          {openInquiries.length === 0 ? <div className="text-xs text-slate-500">استعلامی موجود نیست.</div> : null}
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

function StatCard({ i, l, v, color }: { i: string; l: string; v: string; color: string }) {
  return (
    <div className={`rounded-2xl bg-gradient-to-br ${color} p-4 text-white`}>
      <div className="flex items-center justify-between">
        <span className="text-2xl">{i}</span>
        <span className="text-xs opacity-80">{l}</span>
      </div>
      <div className="mt-3 text-xl font-extrabold font-num">{v}</div>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="mb-3 font-bold text-slate-900">{title}</div>
      {children}
    </div>
  );
}
