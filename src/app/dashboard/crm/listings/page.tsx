import type { Metadata } from "next";
import Link from "next/link";
import { count, eq, inArray, or } from "drizzle-orm";
import { db } from "@/db";
import { agencies, caseFiles, crmContactCaseFiles, crmContactProperties, crmContacts, properties } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { CRM_CATEGORIES } from "@/lib/crm-constants";
import { PageHeader, Panel, EmptyState, Table, TH, TD, Badge } from "@/components/ui";
import { toFa } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "آگهی‌ها و فایل‌ها در پیگیری", robots: { index: false } };

const CATEGORY_LABEL = Object.fromEntries(CRM_CATEGORIES.map((c) => [c.key, c.label]));

/** Per-listing and per-file view: how many contacts are linked, and in which stage. */
export default async function CrmListingsPage() {
  const user = (await getSessionUser())!;

  const myAgencies = await db.select({ id: agencies.id }).from(agencies).where(eq(agencies.ownerId, user.id));
  const agencyIds = myAgencies.map((a) => a.id);

  const [myProps, myFiles, propStats, fileStats] = await Promise.all([
    db.select({ id: properties.id, title: properties.title, slug: properties.slug, status: properties.status })
      .from(properties).where(eq(properties.userId, user.id)).limit(300),
    db.select({ id: caseFiles.id, title: caseFiles.title, clientName: caseFiles.clientName })
      .from(caseFiles).where(or(eq(caseFiles.ownerUserId, user.id), agencyIds.length ? inArray(caseFiles.agencyId, agencyIds) : undefined)).limit(300),
    db.select({ propertyId: crmContactProperties.propertyId, category: crmContacts.category, n: count() })
      .from(crmContactProperties)
      .innerJoin(crmContacts, eq(crmContactProperties.contactId, crmContacts.id))
      .where(eq(crmContacts.ownerId, user.id))
      .groupBy(crmContactProperties.propertyId, crmContacts.category),
    db.select({ caseFileId: crmContactCaseFiles.caseFileId, category: crmContacts.category, n: count() })
      .from(crmContactCaseFiles)
      .innerJoin(crmContacts, eq(crmContactCaseFiles.contactId, crmContacts.id))
      .where(eq(crmContacts.ownerId, user.id))
      .groupBy(crmContactCaseFiles.caseFileId, crmContacts.category),
  ]);

  const summarize = (rows: { category: string; n: number }[]) => {
    const total = rows.reduce((s, r) => s + r.n, 0);
    return { total, parts: rows.filter((r) => r.n > 0) };
  };
  const byProp = new Map<number, { category: string; n: number }[]>();
  for (const r of propStats) byProp.set(r.propertyId, [...(byProp.get(r.propertyId) ?? []), { category: r.category, n: r.n }]);
  const byFile = new Map<number, { category: string; n: number }[]>();
  for (const r of fileStats) byFile.set(r.caseFileId, [...(byFile.get(r.caseFileId) ?? []), { category: r.category, n: r.n }]);

  const renderStats = (rows: { category: string; n: number }[] | undefined) => {
    const s = summarize(rows ?? []);
    if (s.total === 0) return <span className="text-xs text-base-content/50">بدون مشتری</span>;
    return (
      <div className="flex flex-wrap gap-1">
        {s.parts.map((p) => <Badge key={p.category} tone="neutral">{CATEGORY_LABEL[p.category] ?? p.category}: {toFa(p.n)}</Badge>)}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader title="آگهی‌ها و فایل‌ها در پیگیری" icon="Buildings2" subtitle="مشتریان هر آگهی یا فایل را ببینید و با یک کلیک فیلتر کنید" />
      <nav className="tabs tabs-box w-fit" aria-label="بخش‌های پیگیری">
        <Link href="/dashboard/crm" className="tab">مشتریان</Link>
        <Link href="/dashboard/crm/agenda" className="tab">برنامه و آلارم‌ها</Link>
        <Link href="/dashboard/crm/listings" className="tab tab-active">آگهی‌ها و فایل‌ها</Link>
      </nav>

      <Panel title="آگهی‌های من" subtitle="بر اساس مرحلهٔ مشتریان دسته‌بندی شده‌اند.">
        {myProps.length === 0 ? (
          <EmptyState title="آگهی‌ای ندارید" description="پس از ثبت آگهی، مشتریان مرتبط اینجا دیده می‌شوند." icon="Buildings2" />
        ) : (
          <Table head={<tr><TH>آگهی</TH><TH>مشتریان به تفکیک مرحله</TH><TH>عملیات</TH></tr>}>
            {myProps.map((p) => (
              <tr key={p.id}>
                <TD><Link href={`/properties/${p.slug}`} className="font-medium text-primary hover:underline">{p.title}</Link></TD>
                <TD>{renderStats(byProp.get(p.id))}</TD>
                <TD><Link href={`/dashboard/crm?property=${p.id}`} className="btn btn-outline btn-xs">مشتریان این آگهی</Link></TD>
              </tr>
            ))}
          </Table>
        )}
      </Panel>

      <Panel title="فایل‌های من" subtitle="فایل‌های مشتری در آژانس یا حساب شما.">
        {myFiles.length === 0 ? (
          <EmptyState title="فایلی ندارید" description="فایل‌های آژانس و فایل‌های شخصی اینجا نمایش داده می‌شوند." icon="Folder2" />
        ) : (
          <Table head={<tr><TH>فایل</TH><TH>مشتریان به تفکیک مرحله</TH><TH>عملیات</TH></tr>}>
            {myFiles.map((f) => (
              <tr key={f.id}>
                <TD><div className="font-medium">{f.title}</div>{f.clientName ? <div className="text-xs text-base-content/60">{f.clientName}</div> : null}</TD>
                <TD>{renderStats(byFile.get(f.id))}</TD>
                <TD><Link href={`/dashboard/crm?file=${f.id}`} className="btn btn-outline btn-xs">مشتریان این فایل</Link></TD>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
    </div>
  );
}
