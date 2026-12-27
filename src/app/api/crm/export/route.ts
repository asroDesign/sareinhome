import { NextResponse } from "next/server";
import { asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { caseFiles, crmContactCaseFiles, crmContactProperties, crmContacts, properties } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { CRM_CATEGORIES } from "@/lib/crm-constants";
import { contactWhere, parseFilters } from "@/lib/crm-filters";

export const dynamic = "force-dynamic";

const CATEGORY_LABEL = Object.fromEntries(CRM_CATEGORIES.map((c) => [c.key, c.label]));
const cell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;

// GET ?q&cat&property&file → CSV of the agent's contacts, with the same filters as the list (UTF-8 BOM for Excel).
export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "وارد شوید." }, { status: 401 });
  const filters = parseFilters(Object.fromEntries(new URL(req.url).searchParams));

  const contacts = await db
    .select({ id: crmContacts.id, name: crmContacts.name, phone: crmContacts.phone, category: crmContacts.category, source: crmContacts.source, createdAt: crmContacts.createdAt })
    .from(crmContacts)
    .where(contactWhere(user.id, filters, new Set(CRM_CATEGORIES.map((c) => c.key))))
    .orderBy(asc(crmContacts.name))
    .limit(5000);

  const ids = contacts.map((c) => c.id);
  const propRows = ids.length
    ? await db.select({ contactId: crmContactProperties.contactId, title: properties.title }).from(crmContactProperties).innerJoin(properties, eq(crmContactProperties.propertyId, properties.id)).where(inArray(crmContactProperties.contactId, ids))
    : [];
  const fileRows = ids.length
    ? await db.select({ contactId: crmContactCaseFiles.contactId, title: caseFiles.title }).from(crmContactCaseFiles).innerJoin(caseFiles, eq(crmContactCaseFiles.caseFileId, caseFiles.id)).where(inArray(crmContactCaseFiles.contactId, ids))
    : [];
  const byProp = new Map<number, string[]>();
  for (const r of propRows) byProp.set(r.contactId, [...(byProp.get(r.contactId) ?? []), r.title]);
  const byFile = new Map<number, string[]>();
  for (const r of fileRows) byFile.set(r.contactId, [...(byFile.get(r.contactId) ?? []), r.title]);

  const lines = [["نام", "موبایل", "دسته‌بندی", "منبع", "آگهی‌ها", "فایل‌ها", "تاریخ ثبت"].map(cell).join(",")];
  for (const c of contacts) {
    lines.push([
      c.name,
      c.phone ?? "",
      CATEGORY_LABEL[c.category] ?? c.category,
      c.source,
      (byProp.get(c.id) ?? []).join(" | "),
      (byFile.get(c.id) ?? []).join(" | "),
      new Date(c.createdAt).toISOString().slice(0, 10),
    ].map(cell).join(","));
  }
  return new NextResponse("\uFEFF" + lines.join("\r\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="crm-contacts.csv"` },
  });
}
