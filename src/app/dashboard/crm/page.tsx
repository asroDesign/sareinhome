import type { Metadata } from "next";
import Link from "next/link";
import { and, count, eq, isNotNull, sql, desc, gte, asc } from "drizzle-orm";
import { db } from "@/db";
import { caseFiles, crmActivities, crmContacts, properties } from "@/db/schema";
import { contactWhere, filterQuery, parseFilters } from "@/lib/crm-filters";
import { getSessionUser } from "@/lib/auth";
import { CRM_CATEGORIES, getCrmSuggestions } from "@/lib/crm";
import { PageHeader, Panel, EmptyState, Table, TH, TD, Badge, StatCard } from "@/components/ui";
import { formatTehran } from "@/lib/viewings";
import { toFa } from "@/lib/format";
import { AddSuggestionButton, NewContactForm } from "./CrmClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "پیگیری مشتریان", robots: { index: false } };

const CATEGORY_TONE = Object.fromEntries(CRM_CATEGORIES.map((c) => [c.key, c.tone])) as Record<string, "neutral" | "info" | "primary" | "warning" | "success" | "error">;
const CATEGORY_LABEL = Object.fromEntries(CRM_CATEGORIES.map((c) => [c.key, c.label]));

export default async function CrmPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = (await getSessionUser())!;
  const sp = await searchParams;
  const now = new Date();
  const recent = new Date(now.getTime() - 6 * 3_600_000);
  const filters = parseFilters(sp);
  const filter = CRM_CATEGORIES.some((c) => c.key === filters.cat) ? filters.cat : undefined;
  const categoryKeys = new Set(CRM_CATEGORIES.map((c) => c.key));

  const [contacts, counts, openAlarms, upcoming, suggestions, myListings, myFiles] = await Promise.all([
    db.select({
      id: crmContacts.id, name: crmContacts.name, phone: crmContacts.phone, category: crmContacts.category,
      source: crmContacts.source, createdAt: crmContacts.createdAt,
      propertyCount: sql<number>`(select count(*)::int from crm_contact_properties cp where cp.contact_id = ${crmContacts.id})`,
      caseFileCount: sql<number>`(select count(*)::int from crm_contact_case_files cf where cf.contact_id = ${crmContacts.id})`,
      nextDue: sql<Date | null>`(select min(a.due_at) from crm_activities a where a.contact_id = ${crmContacts.id} and a.done = false and a.due_at > now())`,
    })
      .from(crmContacts)
      .where(contactWhere(user.id, filters, categoryKeys))
      .orderBy(desc(crmContacts.updatedAt))
      .limit(300),
    db.select({ category: crmContacts.category, n: count() }).from(crmContacts).where(eq(crmContacts.ownerId, user.id)).groupBy(crmContacts.category),
    db.select({ n: count() }).from(crmActivities).where(and(eq(crmActivities.ownerId, user.id), eq(crmActivities.done, false), isNotNull(crmActivities.dueAt), gte(crmActivities.dueAt, recent))),
    db.select({ id: crmActivities.id, contactId: crmActivities.contactId, kind: crmActivities.kind, body: crmActivities.body, dueAt: crmActivities.dueAt, name: crmContacts.name })
      .from(crmActivities).innerJoin(crmContacts, eq(crmActivities.contactId, crmContacts.id))
      .where(and(eq(crmActivities.ownerId, user.id), eq(crmActivities.done, false), isNotNull(crmActivities.dueAt), gte(crmActivities.dueAt, now)))
      .orderBy(crmActivities.dueAt).limit(5),
    getCrmSuggestions(user.id),
    db.select({ id: properties.id, title: properties.title }).from(properties).where(eq(properties.userId, user.id)).orderBy(asc(properties.title)).limit(200),
    db.select({ id: caseFiles.id, title: caseFiles.title }).from(caseFiles).where(eq(caseFiles.ownerUserId, user.id)).orderBy(asc(caseFiles.title)).limit(200),
  ]);

  const countBy = Object.fromEntries(counts.map((c) => [c.category, c.n]));
  const total = counts.reduce((s, c) => s + c.n, 0);

  return (
    <div className="space-y-6">
      <PageHeader title="پیگیری مشتریان" icon="People" subtitle="مشتریان بازدیدکننده و علاقه‌مند، یادداشت، تسک و آلارم پیامکی" />

      <nav className="tabs tabs-box w-fit" aria-label="بخش‌های پیگیری">
        <Link href="/dashboard/crm" className="tab tab-active">مشتریان</Link>
        <Link href="/dashboard/crm/agenda" className="tab">برنامه و آلارم‌ها</Link>
        <Link href="/dashboard/crm/listings" className="tab">آگهی‌ها و فایل‌ها</Link>
      </nav>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="کل مشتریان" value={toFa(total)} icon="People" tone="primary" href="/dashboard/crm" />
        <StatCard label="بازدید کرده / علاقه‌مند" value={toFa((countBy.visited ?? 0) + (countBy.interested ?? 0))} icon="Eye" tone="info" href="/dashboard/crm?cat=interested" />
        <StatCard label="در حال مذاکره" value={toFa(countBy.negotiating ?? 0)} icon="Messages2" tone="warning" href="/dashboard/crm?cat=negotiating" />
        <StatCard label="آلارم‌های باز" value={toFa(openAlarms[0]?.n ?? 0)} icon="Notification" tone="error" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <form action="/dashboard/crm" method="get" className="grid gap-2 md:grid-cols-[minmax(0,1fr)_200px_200px_auto]">
            {filter ? <input type="hidden" name="cat" value={filter} /> : null}
            <input type="search" name="q" defaultValue={filters.q ?? ""} placeholder="جستجوی نام یا شماره موبایل" aria-label="جستجوی مشتری" className="input input-sm w-full" />
            <select name="property" defaultValue={filters.property ?? ""} aria-label="فیلتر بر اساس آگهی" className="select select-sm w-full">
              <option value="">همهٔ آگهی‌ها</option>
              {myListings.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
            <select name="file" defaultValue={filters.file ?? ""} aria-label="فیلتر بر اساس فایل" className="select select-sm w-full">
              <option value="">همهٔ فایل‌ها</option>
              {myFiles.map((f) => <option key={f.id} value={f.id}>{f.title}</option>)}
            </select>
            <button type="submit" className="btn btn-primary btn-sm">اعمال</button>
          </form>

          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/dashboard/crm${filterQuery({ ...filters, cat: undefined })}`} className={`btn btn-sm ${!filter ? "btn-primary" : "btn-outline"}`}>همه</Link>
            {CRM_CATEGORIES.map((c) => (
              <Link key={c.key} href={`/dashboard/crm${filterQuery({ ...filters, cat: c.key })}`} className={`btn btn-sm ${filter === c.key ? "btn-primary" : "btn-outline"}`}>
                {c.label} <span className="font-num">({toFa(countBy[c.key] ?? 0)})</span>
              </Link>
            ))}
            <a href={`/api/crm/export${filterQuery(filters)}`} className="btn btn-ghost btn-sm ms-auto">خروجی CSV</a>
          </div>

          <Panel title="مشتریان" padding={false}>
            {contacts.length === 0 ? (
              <div className="p-6"><EmptyState title="مشتری‌ای در این بخش نیست" description="از پیشنهادهای کنار صفحه استفاده کنید یا مشتری را دستی ثبت کنید." icon="People" /></div>
            ) : (
              <Table head={<tr><TH>نام</TH><TH>دسته‌بندی</TH><TH>آگهی / فایل</TH><TH>یادآور بعدی</TH></tr>}>
                {contacts.map((c) => (
                  <tr key={c.id}>
                    <TD>
                      <Link href={`/dashboard/crm/${c.id}`} className="font-medium text-primary hover:underline">{c.name}</Link>
                      {c.phone ? <div className="font-num text-xs text-base-content/60" dir="ltr">{c.phone}</div> : null}
                    </TD>
                    <TD><Badge tone={CATEGORY_TONE[c.category] ?? "neutral"}>{CATEGORY_LABEL[c.category] ?? c.category}</Badge></TD>
                    <TD className="font-num">{toFa(c.propertyCount)} آگهی · {toFa(c.caseFileCount)} فایل</TD>
                    <TD className="font-num text-xs">{c.nextDue ? formatTehran(c.nextDue) : "—"}</TD>
                  </tr>
                ))}
              </Table>
            )}
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="پیشنهاد از فعالیت آگهی‌هایتان" subtitle="کاربرانی که آگهی شما را دیده، ذخیره یا بازدید درخواست کرده‌اند.">
            {suggestions.length === 0 ? (
              <p className="text-xs leading-6 text-base-content/65">فعلاً فعالیت تازه‌ای از کاربران ثبت‌نام‌شده برای آگهی‌های شما نیست.</p>
            ) : (
              <ul className="space-y-3">
                {suggestions.slice(0, 30).map((s) => (
                  <li key={s.userId} className="flex items-start justify-between gap-3 rounded-field border border-base-300 p-3">
                    <div className="min-w-0 text-xs">
                      <div className="font-medium text-base-content">{s.name}</div>
                      <div className="mt-1 text-base-content/60">{s.sources.includes("viewing") ? "درخواست بازدید" : s.sources.includes("favorite") ? "ذخیره آگهی" : "بازدید آگهی"} · {s.propertyTitles[0]}{s.propertyTitles.length > 1 ? ` و ${toFa(s.propertyTitles.length - 1)} آگهی دیگر` : ""}</div>
                    </div>
                    <AddSuggestionButton userId={s.userId} propertyIds={s.propertyIds} source={s.sources.includes("viewing") ? "viewing" : s.sources.includes("favorite") ? "favorite" : "visitor"} />
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="یادآورهای پیش رو" subtitle="تسک‌ها، آلارم‌ها و قرارها با زمان مشخص.">
            {upcoming.length === 0 ? (
              <p className="text-xs text-base-content/65">یادآوری زمان‌داری ثبت نشده است.</p>
            ) : (
              <ul className="space-y-2">
                {upcoming.map((a) => (
                  <li key={a.id}>
                    <Link href={`/dashboard/crm/${a.contactId}`} className="block rounded-field bg-base-200/60 p-3 text-xs hover:bg-base-200">
                      <div className="font-medium text-base-content">{a.name} · {a.kind === "meeting" ? "قرار ملاقات" : a.kind === "task" ? "تسک" : "آلارم"}</div>
                      <div className="mt-1 font-num text-base-content/60">{formatTehran(a.dueAt!)}</div>
                      <div className="mt-1 line-clamp-2 text-base-content/75">{a.body}</div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="افزودن مشتری دستی">
            <NewContactForm />
          </Panel>
        </div>
      </div>
    </div>
  );
}
