import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/db";
import { agencies, caseFiles, properties } from "@/db/schema";
import { and, desc, eq, sql } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { formatNumber, toFa } from "@/lib/format";
import { formatJalali } from "@/lib/jalali";
import { EmptyState, Panel, StatCard, StatusBadge, TransactionRow } from "@/components/ui";
import { BreakdownCard, WelcomeCard } from "@/components/analytics";
import { CHART_COLORS } from "@/lib/chart-colors";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "پنل آژانس", robots: { index: false } };

export default async function AgencyHomePage() {
  const user = (await getSessionUser())!;
  const [agency] = user.role === "admin"
    ? await db.select().from(agencies).limit(1)
    : await db.select().from(agencies).where(eq(agencies.ownerId, user.id)).limit(1);

  if (!agency) {
    return (
      <EmptyState
        icon="Building2" title="آژانس شما هنوز ثبت نشده است"
        description="برای راه‌اندازی پنل آژانس، با پشتیبانی تماس بگیرید تا اطلاعات حساب بررسی شود."
        action={{ href: "/support", label: "تماس با پشتیبانی" }}
      />
    );
  }

  const [stats] = await db.execute<{ listings: number; published: number; pending: number; views: number; cases: number; cfViews: number }>(sql`
    select
      (select count(*)::int from properties where agency_id = ${agency.id}) as listings,
      (select count(*)::int from properties where agency_id = ${agency.id} and status = 'published') as published,
      (select count(*)::int from properties where agency_id = ${agency.id} and status = 'pending') as pending,
      coalesce((select sum(views)::int from properties where agency_id = ${agency.id}), 0) as views,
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

  const other = stats.listings - stats.published - stats.pending;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-3">
        <WelcomeCard className="xl:col-span-2" title={agency.name} action={isSubActive ? { href: "/agency/case-files", label: "ثبت فایل مشتری" } : { href: "/packages", label: "خرید اشتراک" }}>
          {isSubActive
            ? <>اشتراک شما فعال است{agency.subscriptionExpiresAt ? ` و تا ${formatJalali(agency.subscriptionExpiresAt)} اعتبار دارد` : ""}.</>
            : <>اشتراک آژانس فعال نیست. برای استفاده از فایل مشتری و نمایش ویژه، اشتراک تهیه کنید.</>}
        </WelcomeCard>
        <div className="grid grid-cols-2 gap-6">
          <StatCard label="آگهی‌ها" value={toFa(formatNumber(stats.listings))} caption={`${toFa(stats.published)} منتشرشده`} href="/agency/listings" icon="House2" tone="success" />
          <StatCard label="بازدید آگهی" value={toFa(formatNumber(stats.views))} caption="مجموع آگهی‌ها" href="/agency/listings" icon="Eye" tone="info" />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <BreakdownCard
          title="وضعیت آگهی‌ها" subtitle={`${toFa(stats.listings)} آگهی آژانس`} total={stats.listings} totalLabel="کل آگهی‌ها"
          focus={{ value: stats.listings ? Math.round((stats.published / stats.listings) * 100) : 0, label: "منتشرشده" }}
          slices={[
            { name: "منتشر شده", value: stats.published, color: CHART_COLORS.primary, icon: "TickCircle", tone: "primary", hint: "قابل مشاهده برای همه" },
            { name: "در انتظار", value: stats.pending, color: CHART_COLORS.warning, icon: "Clock", tone: "warning", hint: "در صف بررسی" },
            { name: "سایر", value: other, color: CHART_COLORS.secondary, icon: "Folder2", tone: "secondary", hint: "آرشیو یا رد شده" },
          ]}
        />
        <Panel title="فایل‌های مشتری" subtitle={`${toFa(stats.cases)} فایل • ${toFa(formatNumber(stats.cfViews))} بازدید`} link={{ href: "/agency/case-files", label: "همه" }}>
          <div className="space-y-5">
            {recentCases.length === 0 ? <p className="py-6 text-center ds-body text-base-content/70">فایلی ثبت نشده است.</p> : null}
            {recentCases.map((c) => (
              <Link key={c.id} href={`/agency/case-files/${c.id}`} className="block">
                <TransactionRow titleFirst icon="Folder2" tone="info" title={c.title} subtitle={c.clientName ? `متقاضی: ${c.clientName}` : formatJalali(c.createdAt)} amount={toFa(c.viewsCount)} unit="بازدید" />
              </Link>
            ))}
          </div>
        </Panel>
        <Panel title="آخرین آگهی‌ها" link={{ href: "/agency/listings", label: "همه" }} className="lg:col-span-2 xl:col-span-1">
          <div className="space-y-5">
            {recentProps.length === 0 ? <p className="py-6 text-center ds-body text-base-content/70">آگهی‌ای ثبت نشده است.</p> : null}
            {recentProps.map((p) => (
              <div key={p.id} className="flex items-center gap-3">
                <span className="block size-9.5 shrink-0 overflow-hidden rounded-field bg-base-200">
                  {p.cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.cover} alt="" className="size-full object-cover" />
                  ) : null}
                </span>
                <span className="min-w-0 flex-1 truncate ds-body text-base-content">{p.title}</span>
                <StatusBadge status={p.status} />
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}
