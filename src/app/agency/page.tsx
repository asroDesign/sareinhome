import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/db";
import { agencies, caseFiles, properties } from "@/db/schema";
import { and, desc, eq, sql } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { Icon } from "@/components/Icon";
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
      <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
        <Icon name="Buildings2" size={56} color="#cbd5e1" />
        <div className="mt-4 font-bold text-slate-800">آژانس شما ثبت نشده است</div>
        <Link href="/support" className="mt-4 inline-block rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white">تماس با پشتیبانی</Link>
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
            <Icon name="Buildings2" size={26} color="#6366f1" variant="Bold" />
            {agency.name}
          </h1>
          <p className="mt-1 text-sm text-slate-500">مدیریت آژانس، فایل‌های مشتری و اشتراک</p>
        </div>
        {isSubActive ? (
          <span className="flex items-center gap-1 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white">
            <Icon name="TickCircle" size={14} color="white" variant="Bold" />
            اشتراک فعال {agency.subscriptionExpiresAt ? `تا ${formatJalali(agency.subscriptionExpiresAt)}` : ""}
          </span>
        ) : (
          <Link href="/packages" className="flex items-center gap-1 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-bold text-white">
            <Icon name="Crown1" size={14} color="white" variant="Bold" />
            خرید اشتراک
          </Link>
        )}
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <StatCard i="House2" l="آگهی‌های فعال" v={toFa(stats?.listings ?? 0)} color="from-emerald-500 to-teal-600" />
        <StatCard i="Folder2" l="فایل‌های مشتری" v={toFa(stats?.cases ?? 0)} color="from-indigo-500 to-purple-600" />
        <StatCard i="Eye" l="بازدید کل فایل‌ها" v={toFa(stats?.cfViews ?? 0)} color="from-amber-500 to-orange-600" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-bold text-slate-900">
              <Icon name="Folder2" size={18} color="#059669" variant="Bold" />
              آخرین فایل‌های مشتری
            </h2>
            <Link href="/agency/case-files" className="text-xs font-bold text-emerald-700 hover:underline">همه</Link>
          </div>
          {recentCases.length === 0 ? <div className="text-xs text-slate-500">فایلی موجود نیست.</div> : (
            <div className="space-y-2">
              {recentCases.map((c) => (
                <Link key={c.id} href={`/agency/case-files/${c.id}`} className="flex items-center justify-between rounded-lg border border-slate-100 p-2 hover:bg-slate-50">
                  <div>
                    <div className="text-xs font-bold text-slate-800">{c.title}</div>
                    {c.clientName ? <div className="text-[10px] text-slate-500">👤 {c.clientName}</div> : null}
                  </div>
                  <div className="text-left text-[11px] text-slate-500 font-num">
                    <div>👁 {toFa(c.viewsCount)}</div>
                    <div className="text-[10px]">{formatJalali(c.createdAt)}</div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-bold text-slate-900">
              <Icon name="House2" size={18} color="#059669" variant="Bold" />
              آخرین آگهی‌های آژانس
            </h2>
            <Link href="/agency/listings" className="text-xs font-bold text-emerald-700 hover:underline">همه</Link>
          </div>
          {recentProps.length === 0 ? <div className="text-xs text-slate-500">آگهی موجود نیست.</div> : (
            <div className="space-y-2">
              {recentProps.map((p) => (
                <div key={p.id} className="flex items-center gap-2 rounded-lg border border-slate-100 p-2">
                  <div className="h-10 w-14 shrink-0 overflow-hidden rounded bg-slate-100">
                    {p.cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.cover} alt="" className="h-full w-full object-cover" />
                    ) : null}
                  </div>
                  <div className="line-clamp-1 flex-1 text-xs font-bold text-slate-800">{p.title}</div>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600">{p.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ i, l, v, color }: { i: Parameters<typeof Icon>[0]["name"]; l: string; v: string; color: string }) {
  return (
    <div className={`rounded-2xl bg-gradient-to-br ${color} p-4 text-white`}>
      <div className="flex items-center justify-between">
        <Icon name={i} size={22} color="white" variant="Bold" />
        <span className="text-xs opacity-80">{l}</span>
      </div>
      <div className="mt-2 text-2xl font-extrabold font-num">{v}</div>
    </div>
  );
}
