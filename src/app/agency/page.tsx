import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/db";
import { agencies, caseFiles, properties } from "@/db/schema";
import { and, desc, eq, sql } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { toFa } from "@/lib/format";
import { formatJalali } from "@/lib/jalali";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "پنل آژانس", robots: { index: false } };

export default async function AgencyHomePage() {
  const user = (await getSessionUser())!;
  const [agency] = user.role === "admin"
    ? await db.select().from(agencies).limit(1)
    : await db.select().from(agencies).where(eq(agencies.ownerId, user.id)).limit(1);

  if (!agency) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm sm:px-10">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-indigo-50 text-xl font-black text-indigo-700">آ</div>
        <div className="mt-5 text-lg font-extrabold text-slate-900">آژانس شما هنوز ثبت نشده است</div>
        <p className="mt-2 text-sm leading-6 text-slate-500">برای راه‌اندازی پنل آژانس، با پشتیبانی تماس بگیرید تا اطلاعات حساب بررسی شود.</p>
        <Link href="/support" className="mt-5 inline-flex rounded-xl bg-indigo-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-indigo-800">تماس با پشتیبانی</Link>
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
      <section className="relative isolate overflow-hidden rounded-[2rem] bg-[#20294b] px-6 py-7 text-white shadow-xl shadow-indigo-950/10 sm:px-9 sm:py-9">
        <div className="absolute -left-14 -top-16 -z-10 h-64 w-64 rounded-full border border-white/10" />
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div><div className="text-xs font-bold text-indigo-200">پیشخوان آژانس</div><h1 className="mt-3 text-2xl font-black sm:text-3xl">{agency.name}</h1><p className="mt-2 max-w-xl text-sm leading-7 text-indigo-50/75">فایل‌های مشتری، آگهی‌ها و وضعیت اشتراک را مدیریت کنید.</p></div>
          <div className="flex flex-wrap items-center gap-2">{isSubActive ? <span className="rounded-xl border border-emerald-200/20 bg-emerald-400/10 px-4 py-3 text-xs font-bold text-emerald-100">اشتراک فعال{agency.subscriptionExpiresAt ? ` تا ${formatJalali(agency.subscriptionExpiresAt)}` : ""}</span> : <Link href="/packages" className="inline-flex min-h-11 items-center rounded-xl bg-amber-400 px-4 text-xs font-extrabold text-amber-950 transition hover:bg-amber-300">مشاهده و خرید اشتراک</Link>}<Link href="/agency/case-files" className="inline-flex min-h-11 items-center rounded-xl bg-white px-4 text-xs font-extrabold text-indigo-950 transition hover:bg-indigo-50">ثبت فایل مشتری <span className="mr-2 text-lg">+</span></Link></div>
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard l="آگهی‌های آژانس" v={toFa(stats?.listings ?? 0)} hint="فایل‌های منتشرشده و در حال بررسی" />
        <StatCard l="فایل‌های مشتری" v={toFa(stats?.cases ?? 0)} hint="پرونده‌های ثبت‌شده" />
        <StatCard l="بازدید فایل‌های مشتری" v={toFa(stats?.cfViews ?? 0)} hint="مجموع بازدیدها" />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-slate-100 pb-3"><div><h2 className="font-extrabold text-slate-900">آخرین فایل‌های مشتری</h2><p className="mt-1 text-[10px] text-slate-400">فعالیت اخیر پرونده‌ها</p></div><Link href="/agency/case-files" className="text-xs font-bold text-indigo-700 hover:underline">همه فایل‌ها ←</Link></div>
          {recentCases.length === 0 ? <Empty text="فایلی ثبت نشده است." /> : <div className="space-y-2">{recentCases.map((c) => <Link key={c.id} href={`/agency/case-files/${c.id}`} className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 p-3 transition hover:border-indigo-200 hover:bg-indigo-50/30"><div className="min-w-0"><div className="truncate text-xs font-bold text-slate-800">{c.title}</div>{c.clientName ? <div className="mt-1 text-[10px] text-slate-500">متقاضی: {c.clientName}</div> : null}</div><div className="shrink-0 text-left text-[10px] text-slate-400"><div>{toFa(c.viewsCount)} بازدید</div><div className="mt-1">{formatJalali(c.createdAt)}</div></div></Link>)}</div>}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-slate-100 pb-3"><div><h2 className="font-extrabold text-slate-900">آخرین آگهی‌های آژانس</h2><p className="mt-1 text-[10px] text-slate-400">وضعیت فایل‌های ملکی</p></div><Link href="/agency/listings" className="text-xs font-bold text-indigo-700 hover:underline">همه آگهی‌ها ←</Link></div>
          {recentProps.length === 0 ? <Empty text="آگهی‌ای ثبت نشده است." /> : <div className="space-y-2">{recentProps.map((p) => <div key={p.id} className="flex items-center gap-3 rounded-xl border border-slate-100 p-2.5"><div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-100">{p.cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.cover} alt={p.title} className="h-full w-full object-cover" />
          ) : <div className="grid h-full place-items-center text-[10px] text-slate-400">بدون تصویر</div>}</div><div className="min-w-0 flex-1"><div className="line-clamp-1 text-xs font-bold text-slate-800">{p.title}</div><span className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${p.status === "published" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{p.status === "published" ? "منتشر شده" : p.status === "pending" ? "در انتظار بررسی" : p.status}</span></div></div>)}</div>}
        </section>
      </div>
    </div>
  );
}

function StatCard({ l, v, hint }: { l: string; v: string; hint: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between gap-2"><span className="text-xs font-bold text-slate-500">{l}</span><span className="h-2 w-2 rounded-full bg-indigo-500" /></div>
      <div className="mt-4 text-2xl font-black text-slate-900 font-num">{v}</div>
      <div className="mt-2 text-[10px] text-slate-400">{hint}</div>
    </div>
  );
}

function Empty({ text }: { text: string }) { return <div className="rounded-xl bg-slate-50 px-4 py-7 text-center text-xs text-slate-500">{text}</div>; }
