import type { Metadata } from "next";
import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { getCrmSuggestions } from "@/lib/crm";
import { getCrmOverview } from "@/lib/crm-dashboard";
import { getTodayBoard } from "@/lib/crm-followup";
import { phoneLinks } from "@/lib/crm-constants";
import { CRM_CATEGORIES, ACTIVITY_KINDS } from "@/lib/crm-constants";
import { PageHeader, Panel, EmptyState, StatCard, Table, TH, TD, Badge } from "@/components/ui";
import { BreakupDonut, ChartLegend, GrowthRadial, MirrorBarChart } from "@/components/charts";
import { CHART_COLORS } from "@/lib/chart-colors";
import { formatTehran } from "@/lib/viewings";
import { toFa } from "@/lib/format";
import { AddSuggestionButton, ActivityRow } from "./CrmClient";
import { CrmTabs } from "./CrmTabs";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "داشبورد CRM", robots: { index: false } };

const KIND_LABEL = Object.fromEntries(ACTIVITY_KINDS.map((k) => [k.key, k.label]));
const VIEWING_STATUS: Record<string, { label: string; tone: "warning" | "success" | "info" }> = {
  requested: { label: "در انتظار تأیید", tone: "warning" },
  confirmed: { label: "تأیید شده", tone: "success" },
  reschedule_proposed: { label: "زمان جدید پیشنهاد شده", tone: "info" },
};
const PALETTE = [CHART_COLORS.primary, CHART_COLORS.info, CHART_COLORS.success, CHART_COLORS.warning, CHART_COLORS.secondary];

export default async function CrmDashboardPage() {
  const user = (await getSessionUser())!;
  const now = new Date();
  const [o, suggestions, board] = await Promise.all([getCrmOverview(user.id, now), getCrmSuggestions(user.id), getTodayBoard(user.id, now)]);
  const { totals, activity } = o;

  const sourceData = o.sources.map((s, i) => ({ name: s.name, value: s.value, color: PALETTE[i % PALETTE.length] }));
  const pipelineTotal = o.pipeline.reduce((s, p) => s + p.n, 0);

  return (
    <div className="space-y-6">
      <PageHeader title="داشبورد CRM" icon="People" subtitle="مشتری‌ها، قرار بازدیدها و پیگیری‌های شما در یک نگاه" />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <CrmTabs active="dashboard" />
        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard/crm/contacts#new-contact" className="btn btn-primary btn-sm">مشتری جدید</Link>
          <Link href="/dashboard/crm/agenda" className="btn btn-outline btn-sm">برنامه امروز</Link>
          <a href="/api/crm/export" className="btn btn-ghost btn-sm">خروجی CSV</a>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="کل مشتریان" value={toFa(totals.total)} icon="People" tone="primary" delta={`+${toFa(totals.new30)}`} caption="در ۳۰ روز گذشته" href="/dashboard/crm/contacts" />
        <StatCard label="در حال مذاکره" value={toFa(totals.negotiating)} icon="Messages2" tone="warning" caption={`${toFa(totals.won)} مشتری موفق`} href="/dashboard/crm/contacts?cat=negotiating" />
        <StatCard label="قرار بازدید در انتظار" value={toFa(o.pendingViewings)} icon="Calendar1" tone="info" caption={`${toFa(o.viewings.length)} قرار پیش رو`} href="/dashboard/viewings" />
        <StatCard label="کار عقب‌افتاده" value={toFa(activity.overdue)} icon="Notification" tone="error" caption={`${toFa(activity.today)} کار برای امروز`} href="/dashboard/crm/agenda" />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Panel title="مشتری جدید و موفق در ۱۲ ماه" subtitle="بر اساس ماه ثبت مشتری" className="xl:col-span-2">
          <MirrorBarChart data={o.months} height={280} upLabel="مشتری جدید" downLabel="موفق" variant="sneat" />
        </Panel>
        <Panel title="نرخ موفقیت" subtitle="سهم مشتریان موفق از کل">
          <div className="flex flex-col items-center gap-4">
            <GrowthRadial value={o.conversion} label="موفقیت" size={170} />
            <dl className="grid w-full grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-field bg-base-200/60 p-2"><dt className="text-base-content/60">کل</dt><dd className="font-num text-base font-semibold">{toFa(totals.total)}</dd></div>
              <div className="rounded-field bg-base-200/60 p-2"><dt className="text-base-content/60">موفق</dt><dd className="font-num text-base font-semibold text-success">{toFa(totals.won)}</dd></div>
              <div className="rounded-field bg-base-200/60 p-2"><dt className="text-base-content/60">منصرف</dt><dd className="font-num text-base font-semibold text-error">{toFa(totals.lost)}</dd></div>
            </dl>
          </div>
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="مراحل پیگیری" subtitle="تعداد مشتری در هر مرحله">
          <ul className="space-y-4">
            {o.pipeline.map((p) => (
              <li key={p.key}>
                <Link href={`/dashboard/crm/contacts?cat=${p.key}`} className="flex items-center justify-between text-sm hover:text-primary">
                  <span>{p.label}</span>
                  <span className="font-num text-base-content/70">{toFa(p.n)}</span>
                </Link>
                <progress className={`progress progress-${p.tone} mt-2 w-full`} value={p.n} max={Math.max(pipelineTotal, 1)} aria-label={p.label} />
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="منبع مشتریان" subtitle="از کجا وارد پیگیری شده‌اند">
          {sourceData.length === 0 ? (
            <EmptyState title="هنوز مشتری ثبت نشده" description="از فهرست مشتریان یا پیشنهادهای آگهی‌ها شروع کنید." icon="People" />
          ) : (
            <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-around">
              <BreakupDonut data={sourceData} size={150} />
              <ChartLegend items={sourceData.map((s) => ({ label: `${s.name} (${toFa(s.value)})`, color: s.color }))} />
            </div>
          )}
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="آگهی‌ها با بیشترین مشتری" subtitle="آگهی‌هایی که بیشترین مشتری پیگیری را دارند" padding={false}>
          {o.topProperties.length === 0 ? (
            <div className="p-6"><EmptyState title="آگهی‌ای مرتبط نیست" description="مشتری را به یک آگهی وصل کنید تا اینجا دیده شود." icon="Buildings2" /></div>
          ) : (
            <Table head={<tr><TH>آگهی</TH><TH>مشتریان</TH><TH /></tr>}>
              {o.topProperties.map((p) => (
                <tr key={p.id}>
                  <TD><Link href={`/properties/${p.slug}`} className="font-medium text-primary hover:underline">{p.title}</Link></TD>
                  <TD className="font-num">{toFa(p.n)}</TD>
                  <TD><Link href={`/dashboard/crm/contacts?property=${p.id}`} className="btn btn-outline btn-xs">مشتریان</Link></TD>
                </tr>
              ))}
            </Table>
          )}
        </Panel>

        <Panel title="قرار بازدیدهای پیش رو" subtitle="درخواست‌های در انتظار و تأیید شده" padding={false}>
          {o.viewings.length === 0 ? (
            <div className="p-6"><EmptyState title="قرار بازدیدی نیست" description="وقتی بازدیدکننده‌ای قرار بگذارد، اینجا می‌بینید." icon="Calendar1" /></div>
          ) : (
            <Table head={<tr><TH>آگهی / بازدیدکننده</TH><TH>زمان</TH><TH>وضعیت</TH></tr>}>
              {o.viewings.map((v) => (
                <tr key={v.id}>
                  <TD>
                    <div className="font-medium">{v.title}</div>
                    <div className="text-xs text-base-content/60">{v.requesterName} · <span dir="ltr" className="font-num">{v.requesterPhone}</span></div>
                  </TD>
                  <TD className="font-num text-xs">{formatTehran(v.scheduledAt)}</TD>
                  <TD><Badge tone={VIEWING_STATUS[v.status]?.tone ?? "neutral"}>{VIEWING_STATUS[v.status]?.label ?? v.status}</Badge></TD>
                </tr>
              ))}
            </Table>
          )}
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Panel title="کارهای امروز" subtitle="به ترتیب اولویت: عقب‌افتاده، پیگیری امروز، بازدید امروز، و مشتری‌هایی که مدتی است تماس نگرفته‌اید" className="xl:col-span-2" padding={false}>
          {board.length === 0 ? (
            <div className="p-6"><EmptyState title="کار امروز ندارید" description="همه پیگیری‌ها انجام شده است. مشتری‌های بی‌پاسخ بعد از ۷ روز اینجا می‌آیند." icon="Calendar1" /></div>
          ) : (
            <ul className="divide-y divide-base-300">
              {board.map((b) => {
                const links = phoneLinks(b.phone);
                const tone = b.priority === 0 ? "error" : b.priority === 2 ? "info" : b.priority === 3 ? "warning" : "primary";
                const label = b.priority === 0 ? "عقب‌افتاده" : b.priority === 1 ? "امروز" : b.priority === 2 ? "بازدید" : "بی‌پاسخ";
                return (
                  <li key={b.key} className="flex flex-wrap items-center justify-between gap-3 px-6 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <Link href={b.href} className="font-medium text-primary hover:underline">{b.name}</Link>
                        <Badge tone={tone}>{label}</Badge>
                      </div>
                      <p className="mt-1 text-xs leading-6 text-base-content/75">{b.reason}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {links ? (
                        <>
                          <a href={links.tel} className="btn btn-primary btn-outline btn-xs">تماس</a>
                          <a href={links.wa} target="_blank" rel="noopener noreferrer" className="btn btn-success btn-outline btn-xs">واتساپ</a>
                        </>
                      ) : null}
                      {b.activityId ? <ActivityRow id={b.activityId} done={false} /> : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel title="پیشنهاد از فعالیت آگهی‌ها" subtitle="کاربرانی که آگهی شما را دیده یا ذخیره کرده‌اند">
          {suggestions.length === 0 ? (
            <p className="text-xs leading-6 text-base-content/65">فعلاً فعالیت تازه‌ای نیست.</p>
          ) : (
            <ul className="space-y-3">
              {suggestions.slice(0, 6).map((s) => (
                <li key={s.userId} className="flex items-start justify-between gap-3 rounded-field border border-base-300 p-3">
                  <div className="min-w-0 text-xs">
                    <div className="font-medium text-base-content">{s.name}</div>
                    <div className="mt-1 text-base-content/60">{s.sources.includes("viewing") ? "درخواست بازدید" : s.sources.includes("favorite") ? "ذخیره آگهی" : "بازدید آگهی"} · {s.propertyTitles[0]}</div>
                  </div>
                  <AddSuggestionButton userId={s.userId} propertyIds={s.propertyIds} source={s.sources.includes("viewing") ? "viewing" : s.sources.includes("favorite") ? "favorite" : "visitor"} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title="فعالیت‌های اخیر" subtitle="آخرین یادداشت‌ها، تسک‌ها و آلارم‌هایی که ثبت کرده‌اید" padding={false}>
        {o.recent.length === 0 ? (
          <div className="p-6"><EmptyState title="فعالیتی ثبت نشده" description="از صفحهٔ هر مشتری یادداشت یا تسک ثبت کنید." icon="Notification" /></div>
        ) : (
          <ul className="divide-y divide-base-300">
            {o.recent.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 text-sm">
                <div className="min-w-0">
                  <Link href={`/dashboard/crm/${r.contactId}`} className="font-medium text-primary hover:underline">{r.name}</Link>
                  <span className="mx-2 text-xs text-base-content/60">{KIND_LABEL[r.kind] ?? r.kind}</span>
                  <span className="text-xs text-base-content/75">{r.body.slice(0, 120)}</span>
                </div>
                <span className="font-num text-xs text-base-content/60">{formatTehran(r.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
