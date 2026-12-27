import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq, inArray, or } from "drizzle-orm";
import { db } from "@/db";
import { agencies, caseFiles, crmActivities, crmContactCaseFiles, crmContactProperties, crmContacts, properties } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { ACTIVITY_KINDS, CRM_CATEGORIES } from "@/lib/crm";
import { ownContact } from "@/lib/crm-access";
import { Panel, PageHeader, Badge, EmptyState } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { formatTehran } from "@/lib/viewings";
import { propertyHref } from "@/lib/property-url";
import { ActivityForm, ActivityRow, ContactEditor, DeleteContactButton, DetachButton, LinkForm } from "../CrmClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "پرونده مشتری", robots: { index: false } };

const KIND_LABEL = Object.fromEntries(ACTIVITY_KINDS.map((k) => [k.key, k.label]));
const CATEGORY_LABEL = Object.fromEntries(CRM_CATEGORIES.map((c) => [c.key, c.label]));

export default async function CrmContactPage({ params }: { params: Promise<{ id: string }> }) {
  const user = (await getSessionUser())!;
  const id = Number((await params).id);
  const contact = await ownContact(id, user.id);
  if (!contact) notFound();

  const [linkedProps, myProps, agencyRows, linkedCases, activities] = await Promise.all([
    db.select({ id: properties.id, title: properties.title, slug: properties.slug })
      .from(crmContactProperties).innerJoin(properties, eq(crmContactProperties.propertyId, properties.id))
      .where(eq(crmContactProperties.contactId, id)),
    db.select({ id: properties.id, title: properties.title }).from(properties).where(eq(properties.userId, user.id)).limit(200),
    db.select({ id: agencies.id }).from(agencies).where(eq(agencies.ownerId, user.id)),
    db.select({ id: caseFiles.id, title: caseFiles.title, clientName: caseFiles.clientName })
      .from(crmContactCaseFiles).innerJoin(caseFiles, eq(crmContactCaseFiles.caseFileId, caseFiles.id))
      .where(eq(crmContactCaseFiles.contactId, id)),
    db.select().from(crmActivities).where(and(eq(crmActivities.contactId, id), eq(crmActivities.ownerId, user.id))).orderBy(asc(crmActivities.dueAt)),
  ]);

  // Case files this agent may link: own files, or files of an agency they own.
  const agencyIds = agencyRows.map((a) => a.id);
  const myCases = await db.select({ id: caseFiles.id, title: caseFiles.title, clientName: caseFiles.clientName }).from(caseFiles)
    .where(or(eq(caseFiles.ownerUserId, user.id), agencyIds.length ? inArray(caseFiles.agencyId, agencyIds) : undefined))
    .limit(200);
  const linkedCaseIds = new Set(linkedCases.map((c) => c.id));
  const linkedPropIds = new Set(linkedProps.map((p) => p.id));

  return (
    <div className="space-y-6">
      <PageHeader
        title={contact.name}
        icon="People"
        tone="primary"
        subtitle={[contact.phone, CATEGORY_LABEL[contact.category]].filter(Boolean).join(" · ")}
      />
      <Link href="/dashboard/crm/contacts" className="-mt-4 inline-flex items-center gap-1 text-xs text-primary hover:underline">
        <Icon name="ArrowRight2" size={13} /> بازگشت به لیست مشتریان
      </Link>

      <Panel title="مشخصات و دسته‌بندی">
        <ContactEditor id={contact.id} name={contact.name} phone={contact.phone} category={contact.category} />
        <div className="mt-4 flex justify-end"><DeleteContactButton id={contact.id} /></div>
      </Panel>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="آگهی‌ها و فایل‌های مرتبط" subtitle="آگهی‌ها و پرونده‌هایی که این مشتری به آن‌ها علاقه دارد.">
          <div className="space-y-4">
            <ul className="space-y-2">
              {linkedProps.length === 0 ? <li className="text-xs text-base-content/60">آگهی‌ای پیوند نخورده است.</li> : null}
              {linkedProps.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-2 rounded-field bg-base-200/60 p-2 text-xs">
                  <Link href={propertyHref(p.slug)} className="truncate text-primary hover:underline">{p.title}</Link>
                  <DetachButton contactId={contact.id} propertyId={p.id} />
                </li>
              ))}
              {linkedCases.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-2 rounded-field bg-base-200/60 p-2 text-xs">
                  <span className="truncate"><Icon name="Folder2" size={13} className="ml-1 inline-block align-middle" /> {c.title}{c.clientName ? ` · ${c.clientName}` : ""}</span>
                  <DetachButton contactId={contact.id} caseFileId={c.id} />
                </li>
              ))}
            </ul>
            <LinkForm
              contactId={contact.id}
              properties={myProps.filter((p) => !linkedPropIds.has(p.id))}
              caseFiles={myCases.filter((c) => !linkedCaseIds.has(c.id))}
            />
          </div>
        </Panel>

        <Panel title="یادداشت، تسک و آلارم" subtitle="آلارم یا قرار با زمان مشخص، یک یادآور پیامکی برای شما می‌فرستد.">
          <ActivityForm contactId={contact.id} />
        </Panel>
      </div>

      <Panel title="تاریخچه پیگیری">
        {activities.length === 0 ? (
          <EmptyState title="هنوز یادداشتی ثبت نشده است" icon="DocumentText" />
        ) : (
          <ul className="divide-y divide-base-300">
            {activities.map((a) => (
              <li key={a.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={a.kind === "meeting" ? "info" : a.kind === "note" ? "neutral" : "warning"}>{KIND_LABEL[a.kind] ?? a.kind}</Badge>
                    {a.dueAt ? <span className="font-num text-xs text-base-content/65">{formatTehran(a.dueAt)}</span> : null}
                    {a.done ? <span className="text-xs text-success">انجام شد</span> : null}
                  </div>
                  <p className="mt-1 whitespace-pre-line text-sm leading-7 text-base-content">{a.body}</p>
                  <div className="mt-1 text-2xs text-base-content/50">ثبت: {formatTehran(a.createdAt)}</div>
                </div>
                <div className="flex items-center gap-2">
                  <ActivityRow id={a.id} done={a.done} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
