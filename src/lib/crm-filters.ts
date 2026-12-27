import { and, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { crmContactCaseFiles, crmContactProperties, crmContacts } from "@/db/schema";

export type ContactFilters = { q?: string; cat?: string; property?: number; file?: number };

const escapeLike = (s: string) => s.replace(/[\\%_]/g, (m) => `\\${m}`);

/** Filter for crm_contacts owned by `ownerId`. Search is on name and phone; links are exact ids. */
export function contactWhere(ownerId: number, f: ContactFilters, categoryKeys: Set<string>): SQL | undefined {
  const parts: (SQL | undefined)[] = [eq(crmContacts.ownerId, ownerId)];
  const q = f.q?.trim().slice(0, 80);
  if (q) {
    const like = `%${escapeLike(q)}%`;
    parts.push(or(ilike(crmContacts.name, like), ilike(crmContacts.phone, like)));
  }
  if (f.cat && categoryKeys.has(f.cat)) parts.push(eq(crmContacts.category, f.cat));
  if (f.property) parts.push(sql`exists (select 1 from ${crmContactProperties} cp where cp.contact_id = ${crmContacts.id} and cp.property_id = ${f.property})`);
  if (f.file) parts.push(sql`exists (select 1 from ${crmContactCaseFiles} cf where cf.contact_id = ${crmContacts.id} and cf.case_file_id = ${f.file})`);
  return and(...parts);
}

export function parseFilters(sp: Record<string, string | undefined>): ContactFilters {
  const num = (v?: string) => (v && /^\d+$/.test(v) ? Number(v) : undefined);
  return { q: sp.q?.slice(0, 80), cat: sp.cat, property: num(sp.property), file: num(sp.file) };
}

/** Query string for links, keeping only filters that are set. */
export function filterQuery(f: ContactFilters, extra: Record<string, string> = {}): string {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.cat) p.set("cat", f.cat);
  if (f.property) p.set("property", String(f.property));
  if (f.file) p.set("file", String(f.file));
  for (const [k, v] of Object.entries(extra)) p.set(k, v);
  const s = p.toString();
  return s ? `?${s}` : "";
}
