import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/db";
import { agencies, caseFiles, properties } from "@/db/schema";
import { and, desc, eq, sql } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { toFa } from "@/lib/format";
import { formatJalali } from "@/lib/jalali";
import { Panel, StatCard, StatusBadge } from "@/components/ui";
import { StatusDonut, CHART_COLORS } from "@/components/charts";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "پنل آژانس", robots: { index: false } };

export default async function AgencyHomePage() {
  const user = (await getSessionUser())!;
  const [agency] = user.role === "admin"
    ? await db.select().from(agencies).limit(1)
    : await db.select().from(agencies).where(eq(agencies.ownerId, user.id)).limit(1);

  if (!agency) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-base-300 bg-base-100 px-6 py-12 text-center shadow-sm sm:px-10">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-info/10 text-xl font-black text-info">آ</div>
        <div className="mt-5 text-lg font-extrabold text-base-content">آژانس شما هنوز ثبت نشده است</div>
        <p className="mt-2 text-sm leading-6 text-base-content/55">برای راه‌اندازی پنل آژانس، با پشتیبانی تماس بگیرید تا اطلاعات حساب بررسی شود.</p>
        <Link href="/support" className="mt-5 inline-flex rounded-xl bg-info px-5 py-3 text-sm font-bold text-white transition hover:bg-info/80">تماس با پشتیبانی</Link>
      </div>
    );
  }

  const [stats] = await db.execute<{ listings: number; cases: number; cfViews: number }>(sql`
    select
      (select count(*)::int from properties where agency_id = ${agency.id}) as listings,
      (select count(*)::int from case_files where agency_id = ${agency.id}) as cases,
      coalesce((select sum(views_count)::int from case_files where agency_id = ${agency.id}), 0) as "cfViews"
  `).then((r) => r.rows);

  const recentCases = await db
    .select({ id: caseFiles.id, title: caseFiles.title, clientName: caseFiles.clientName, viewsCount: caseFiles.viewsCount, createdAt: caseFiles.createdAt })
    .from(caseFiles)
    .where(eq(caseFiles.agencyId, agency.id))
    .orderBy(desc(caseFiles.createdAt))
    .limit(5);

  const recentProps = await db
    .select({ id: properties.id, title: properties.title, cover: properties.coverImage, status: properties.status })
    .from(properties)
    .where(and(eq(properties.agencyId, agency.id)))
    .orderBy(desc(properties.createdAt))
    .limit(5);

  const isSubActive = agency.subscriptionActive && (!agency.subscriptionExpiresAt || new Date(agency.subscriptionExpiresAt) > new Date());

  return (
    <div className="space-y-6 pb-8">
      <section className="card bg-neutral px-6 py-7 text-neutral-content shadow-sm sm:px-8 sm:py-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <div className="badge badge-primary">پیشخوان آژانس</div>
            <h1 className="mt-3 text-2xl font-black text-white sm:text-3xl">{agency.name}</h1>
            <p className="mt-2 max-w-xl text-sm leading-7 text-neutral-content/70">فایل‌های مشتری، آگهی‌ها و وضعیت اشتراک را مدیریت کنید.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {isSubActive ? <span className="badge badge-success badge-lg">اشتراک فعال{agency.subscriptionExpiresAt ? ` تا ${formatJalali(agency.subscriptionExpiresAt)}` : ""}</span> : <Link href="/packages" className="btn btn-warning btn-sm">مشاهده و خرید اشتراک</Link>}
            <Link href="/agency/case-files" className="btn btn-sm bg-base-100 text-neutral hover:bg-base-200">ثبت فایل مشتری +</Link>
          </div>
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="آگهی‌های آژانس" value={toFa(stats?.listings ?? 0)} caption="فایل‌های منتشرشده و در حال بررسی" href="/agency/listings" icon="House2" tone="primary" />
        <StatCard label="فایل‌های مشتری" value={toFa(stats?.cases ?? 0)} caption="پرونده‌های ثبت‌شده" href="/agency/case-files" icon="Folder2" tone="info" />
        <StatCard label="بازدید فایل‌های مشتری" value={toFa(stats?.cfViews ?? 0)} caption="مجموع بازدیدها" href="/agency/case-files" icon="Eye" tone="accent" />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <section className="rounded-2xl border border-base-300 bg-base-100 p-5 shadow-sm sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-base-200 pb-3"><div><h2 className="font-extrabold text-base-content">آخرین فایل‌های مشتری</h2><p className="mt-1 text-[10px] text-base-content/45">فعالیت اخیر پرونده‌ها</p></div><Link href="/agency/case-files" className="text-xs font-bold text-info hover:underline">همه فایل‌ها ←</Link></div>
          {recentCases.length === 0 ? <div className="rounded-xl bg-base-200/60 px-4 py-7 text-center text-xs text-base-content/55">فایلی ثبت نشده است.</div> : <div className="space-y-2">{recentCases.map((c) => <Link key={c.id} href={`/agency/case-files/${c.id}`} className="flex items-center justify-between gap-4 rounded-xl border border-base-200 p-3 transition hover:border-info/40 hover:bg-info/5"><div className="min-w-0"><div className="truncate text-xs font-bold text-base-content">{c.title}</div>{c.clientName ? <div className="mt-1 text-[10px] text-base-content/55">متقاضی: {c.clientName}</div> : null}</div><div className="shrink-0 text-left text-[10px] text-base-content/45"><div>{toFa(c.viewsCount)} بازدید</div><div className="mt-1">{formatJalali(c.createdAt)}</div></div></Link>)}</div>}
        </section>

        <section className="rounded-2xl border border-base-300 bg-base-100 p-5 shadow-sm sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-base-200 pb-3"><div><h2 className="font-extrabold text-base-content">آخرین آگهی‌های آژانس</h2><p className="mt-1 text-[10px] text-base-content/45">وضعیت فایل‌های ملکی</p></div><Link href="/agency/listings" className="text-xs font-bold text-info hover:underline">همه آگهی‌ها ←</Link></div>
          {recentProps.length === 0 ? <div className="rounded-xl bg-base-200/60 px-4 py-7 text-center text-xs text-base-content/55">آگهی‌ای ثبت نشده است.</div> : <div className="space-y-2">{recentProps.map((p) => <div key={p.id} className="flex items-center gap-3 rounded-xl border border-base-200 p-2.5"><div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-base-200">{p.cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.cover} alt={p.title} className="h-full w-full object-cover" />
          ) : <div className="grid h-full place-items-center text-[10px] text-base-content/45">بدون تصویر</div>}</div><div className="min-w-0 flex-1"><div className="line-clamp-1 text-xs font-bold text-base-content">{p.title}</div><span className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${p.status === "published" ? "bg-success/10 text-success" : "bg-warning/10 text-warning"}`}>{p.status === "published" ? "منتشر شده" : p.status === "pending" ? "در انتظار بررسی" : p.status}</span></div></div>)}</div>}
        </section>
      </div>
    </div>
  );
}

