import Link from "next/link";
import type { Metadata } from "next";
import { db } from "@/db";
import { bookings, categories, inquiries, properties } from "@/db/schema";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { formatPrice, toFa } from "@/lib/format";
import { formatJalali } from "@/lib/jalali";
import { getSessionUser } from "@/lib/auth";
import { PushToggle } from "@/components/PushToggle";
import { Panel, StatCard, StatusBadge } from "@/components/ui";
import { RevenueAreaChart, StatusDonut, CHART_COLORS } from "@/components/charts";
import { fillSeries } from "@/lib/series";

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

  // Revenue of my properties over the last 7 days + booking status split.
  const revenueBuckets = propertyIds.length
    ? await db.execute<{ day: string; value: number }>(sql`
        select to_char(created_at::date, 'YYYY-MM-DD') as day,
               coalesce(sum(total)::bigint::int, 0) as value
        from bookings where ${inArray(bookings.propertyId, propertyIds)}
          and created_at >= now() - interval '7 days' group by 1`).then((r) => r.rows)
    : [];
  const revenueData = fillSeries(revenueBuckets, (label, b) => ({ label, value: b.value }));
  const bookingStatus = propertyIds.length
    ? await db.execute<{ status: string; value: number }>(sql`
        select status, count(*)::int as value from bookings
        where ${inArray(bookings.propertyId, propertyIds)} group by status`).then((r) => r.rows)
    : [];
  const statusMeta: Record<string, { name: string; color: string }> = {
    confirmed: { name: "تأیید شده", color: CHART_COLORS.primary },
    pending: { name: "در انتظار", color: CHART_COLORS.warning },
    cancelled: { name: "لغو شده", color: CHART_COLORS.error },
    completed: { name: "تکمیل شده", color: CHART_COLORS.info },
  };
  const statusDonut = bookingStatus.map((r) => ({
    name: statusMeta[r.status]?.name ?? r.status,
    value: r.value,
    color: statusMeta[r.status]?.color,
  }));

  return (
    <div className="space-y-6 pb-8">
      <section className="card bg-neutral px-6 py-7 text-neutral-content shadow-sm sm:px-8 sm:py-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <div className="badge badge-primary">پیشخوان میزبان</div>
            <h1 className="mt-3 text-2xl font-black text-white sm:text-3xl">سلام {user.name}</h1>
            <p className="mt-2 max-w-xl text-sm leading-7 text-neutral-content/70">اقامتگاه‌ها، رزروهای تازه و وضعیت درآمدتان را مدیریت کنید.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/submit" className="btn btn-sm bg-base-100 text-neutral hover:bg-base-200">ثبت اقامتگاه +</Link>
            <Link href="/host/calendar" className="btn btn-ghost btn-sm border border-white/20 bg-white/5 text-white hover:bg-white/10">تقویم قیمت‌گذاری</Link>
          </div>
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="اقامتگاه‌ها" value={toFa(myProps.length)} caption="آگهی‌های روزانه" href="/host/listings" icon="House2" tone="primary" />
        <StatCard label="رزروها" value={toFa(statsRow?.totalBookings ?? 0)} caption="همه درخواست‌ها" href="/host/bookings" icon="Calendar1" tone="info" />
        <StatCard label="درآمد اقامتگاه‌ها" value={formatPrice(statsRow?.totalRevenue ?? 0)} caption="مجموع رزروها" href="/host/wallet" icon="MoneyRecive" tone="success" priceMode />
        <StatCard label="کمیسیون ثبت‌شده" value={formatPrice(statsRow?.totalCommission ?? 0)} caption="سهم سامانه" href="/host/wallet" icon="Chart" tone="warning" priceMode />
        <StatCard label="کیف پول میزبان" value={formatPrice(balance)} caption="مشاهده گردش مالی" href="/host/wallet" icon="Wallet2" tone="accent" priceMode />
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <Panel title="درآمد ۷ روز اخیر" subtitle="مجموع رزروهای اقامتگاه‌های شما" className="xl:col-span-2">
          <RevenueAreaChart data={revenueData} name="درآمد" />
        </Panel>
        <Panel title="وضعیت رزروها" subtitle="توزیع بر اساس وضعیت">
          {statusDonut.length ? (
            <StatusDonut centerLabel="رزرو" data={statusDonut} />
          ) : (
            <div className="py-8 text-center text-xs text-base-content/55">رزروی برای نمایش وجود ندارد.</div>
          )}
        </Panel>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(300px,.8fr)]">
        <div className="space-y-6">
          <Panel title="اقامتگاه‌های من" subtitle="آگهی‌های فعال اجاره روزانه">
            {myProps.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-base-300 bg-base-200/60 p-9 text-center">
                <div className="text-sm font-bold text-base-content">هنوز اقامتگاهی ثبت نکرده‌اید</div><p className="mt-2 text-xs leading-6 text-base-content/55">اولین آگهی خود را اضافه کنید تا آماده دریافت رزرو شود.</p><Link href="/submit" className="mt-4 inline-flex rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-white">ثبت اولین اقامتگاه</Link>
              </div>
            ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                {myProps.map((p) => (
                  <Link key={p.id} href={`/host/calendar?propertyId=${p.id}`} className="group flex gap-3 overflow-hidden rounded-2xl border border-base-300 bg-base-100 p-2.5 transition hover:border-primary/40 hover:shadow-md">
                    <div className="h-24 w-28 shrink-0 overflow-hidden rounded-xl bg-base-200">
                      {p.cover ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.cover} alt={p.title} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="line-clamp-2 text-xs font-extrabold leading-5 text-base-content">{p.title}</div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-base-content/55">
                        <span>{toFa(p.views)} بازدید</span>
                        {p.commissionRate ? <span className="rounded-md bg-warning/10 px-1.5 py-0.5 font-bold text-warning">کمیسیون {toFa(p.commissionRate)}٪</span> : null}
                      </div>
                      <div className="mt-1 text-xs font-bold text-success font-num">{formatPrice(p.price)}/شب</div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </Panel>

          <Panel title="رزروهای اخیر" subtitle="آخرین درخواست‌های مهمانان">
            {recentBookings.length === 0 ? (
              <div className="rounded-xl bg-base-200/60 px-4 py-8 text-center text-xs text-base-content/55">رزروی برای نمایش وجود ندارد.</div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-base-200">
                <table className="w-full min-w-[600px] text-right text-xs">
                  <thead className="bg-base-200/60 text-base-content/55">
                    <tr>
                      <th className="p-2 font-bold">مهمان</th>
                      <th className="p-2 font-bold">ورود/خروج</th>
                      <th className="p-2 font-bold">شب</th>
                      <th className="p-2 font-bold">سهم شما</th>
                      <th className="p-2 font-bold">وضعیت</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-base-200">
                    {recentBookings.map((b) => (
                      <tr key={b.id} className="hover:bg-base-200/60">
                        <td className="p-3 font-bold text-base-content">{b.guestName}</td>
                        <td className="p-3 text-[10px] text-base-content/55">{formatJalali(b.checkIn)} تا {formatJalali(b.checkOut)}</td>
                        <td className="p-3 font-num">{toFa(b.nights)}</td>
                        <td className="p-3 font-bold text-success font-num">{formatPrice(b.hostShare)}</td>
                        <td className="p-3">
                          <span className={`badge badge-sm font-num ${b.status === "confirmed" ? "bg-success/10 text-success" : "bg-warning/10 text-warning"}`}>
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
          {openInquiries.length === 0 ? <div className="rounded-xl bg-base-200/60 px-4 py-7 text-center text-xs text-base-content/55">استعلامی برای نمایش وجود ندارد.</div> : null}
          {openInquiries.map((i) => (
            <Link key={i.id} href={`/host/inquiries/${i.id}`} className="block border-b border-base-200 py-2 text-xs hover:bg-base-200/60">
              <div className="font-bold text-base-content">{i.requesterName} — {toFa(i.guests)} نفر</div>
              <div className="text-[10px] text-base-content/55 font-num">{formatJalali(i.checkIn)} تا {formatJalali(i.checkOut)}</div>
              {i.budget ? <div className="mt-0.5 text-success font-bold font-num">بودجه: {formatPrice(i.budget)}</div> : null}
            </Link>
          ))}
        </Panel>
        </div>
      </div>
    </div>
  );
}

