import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, desc, eq, inArray, or } from "drizzle-orm";
import { db } from "@/db";
import { agencies, caseFiles, cities, crmActivities, crmContactCaseFiles, crmContactProperties, crmContacts, properties } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { ACTIVITY_KINDS, CRM_CATEGORIES, CONTACT_OUTCOME_LABEL, phoneLinks } from "@/lib/crm";
import { matchPropertiesForClient } from "@/lib/crm-match";
import { formatNumber, toFa } from "@/lib/format";
import { ClientPreferences, ContactLogForm } from "./ClientPanels";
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

  const [linkedProps, myProps, agencyRows, linkedCases, activities, cityOptions, matches] = await Promise.all([
    db.select({ id: properties.id, title: properties.title, slug: properties.slug })
      .from(crmContactProperties).innerJoin(properties, eq(crmContactProperties.propertyId, properties.id))
      .where(eq(crmContactProperties.contactId, id)),
    db.select({ id: properties.id, title: properties.title }).from(properties).where(eq(properties.userId, user.id)).limit(200),
    db.select({ id: agencies.id }).from(agencies).where(eq(agencies.ownerId, user.id)),
    db.select({ id: caseFiles.id, title: caseFiles.title, clientName: caseFiles.clientName })
      .from(crmContactCaseFiles).innerJoin(caseFiles, eq(crmContactCaseFiles.caseFileId, caseFiles.id))
      .where(eq(crmContactCaseFiles.contactId, id)),
    db.select().from(crmActivities).where(and(eq(crmActivities.contactId, id), eq(crmActivities.ownerId, user.id))).orderBy(desc(crmActivities.createdAt)).limit(200),
    db.select({ id: cities.id, name: cities.name }).from(cities).orderBy(asc(cities.name)).limit(600),
    matchPropertiesForClient(contact),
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
      <div className="-mt-4 flex flex-wrap items-center justify-between gap-3">
        <Link href="/dashboard/crm/contacts" className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
          <Icon name="ArrowRight2" size={13} /> بازگشت به لیست مشتریان
        </Link>
        {phoneLinks(contact.phone) ? (
          <div className="flex flex-wrap gap-2">
            <a href={phoneLinks(contact.phone)!.tel} className="btn btn-primary btn-sm">تماس</a>
            <a href={phoneLinks(contact.phone)!.wa} target="_blank" rel="noopener noreferrer" className="btn btn-success btn-outline btn-sm">واتساپ</a>
          </div>
        ) : <span className="text-xs text-warning">شماره موبایل ثبت نشده است</span>}
      </div>

      <Panel title="مشخصات و دسته‌بندی">
        <ContactEditor id={contact.id} name={contact.name} phone={contact.phone} category={contact.category} />
        <div className="mt-4 flex justify-end"><DeleteContactButton id={contact.id} /></div>
      </Panel>

      <div className="grid gap-6 xl:grid-cols-3">
        <Panel title="آنچه مشتری می‌خواهد" subtitle="با این ترجیحات، آگهی‌های مناسب به‌طور خودکار پیشنهاد می‌شوند." className="xl:col-span-2">
          <ClientPreferences
            contactId={contact.id}
            dealType={contact.dealType}
            cityId={contact.cityId}
            budgetMax={contact.budgetMax}
            roomsMin={contact.roomsMin}
            areaMin={contact.areaMin}
            cities={cityOptions}
          />
        </Panel>
        <Panel title="آگهی‌های مناسب" subtitle={contact.dealType ? "آگهی‌های منتشرشده که با ترجیحات مشتری می‌خوانند" : "ابتدا نوع معامله را مشخص کنید"}>
          {matches.length === 0 ? (
            <p className="text-xs leading-6 text-base-content/65">{contact.dealType ? "فعلاً آگهی مناسبی پیدا نشد. سقف بودجه یا شهر را بازبینی کنید." : "با انتخاب نوع معامله، آگهی‌های مناسب نمایش داده می‌شوند."}</p>
          ) : (
            <ul className="space-y-2">
              {matches.map((m) => (
                <li key={m.id}>
                  <Link href={propertyHref(m.slug)} className="block rounded-field bg-base-200/60 p-3 text-xs hover:bg-base-200">
                    <div className="font-medium text-base-content">{m.title}</div>
                    <div className="mt-1 flex flex-wrap gap-x-3 text-base-content/65">
                      {m.price ? <span className="font-num">{formatNumber(m.price)} تومان</span> : null}
                      {m.rooms ? <span className="font-num">{toFa(m.rooms)} خواب</span> : null}
                      {m.area ? <span className="font-num">{toFa(m.area)} متر</span> : null}
                      {m.isVerified ? <span className="text-success">تأیید شده</span> : null}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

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

      <Panel title="ثبت تماس یا پیام" subtitle="نتیجهٔ هر تماس را ثبت کنید؛ تاریخ آخرین تماس و پیگیری بعدی با همین فرم به‌روز می‌شود.">
        <ContactLogForm contactId={contact.id} />
      </Panel>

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
                    {a.outcome ? <Badge tone="primary">{CONTACT_OUTCOME_LABEL[a.outcome] ?? a.outcome}</Badge> : null}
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
