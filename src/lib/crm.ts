import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { properties } from "@/db/schema";

export * from "@/lib/crm-constants";

/**
 * People who engaged with this agent's listings and are not yet in the CRM:
 * signed-in visitors (property_views), users who favourited a listing, and
 * people who booked a viewing. Guests are not listed: there is no account to contact.
 */
export async function getCrmSuggestions(agentId: number) {
  const rows = await db.execute<{
    user_id: number; name: string; phone: string; source: string; property_id: number; property_title: string; last_at: Date;
  }>(sql`
    select * from (
      select u.id as user_id, u.name, u.phone, 'visitor' as source, p.id as property_id, p.title as property_title, max(pv.created_at) as last_at
      from property_views pv
      join users u on pv.viewer_key = 'u:' || u.id::text
      join properties p on p.id = pv.property_id
      where p.user_id = ${agentId} and u.id <> ${agentId}
      group by u.id, u.name, u.phone, p.id, p.title
      union all
      select u.id, u.name, u.phone, 'favorite', p.id, p.title, f.created_at
      from favorites f
      join users u on u.id = f.user_id
      join properties p on p.id = f.property_id
      where p.user_id = ${agentId} and u.id <> ${agentId}
      union all
      select u.id, u.name, u.phone, 'viewing', p.id, p.title, v.created_at
      from property_viewings v
      join users u on u.id = v.requester_id
      join properties p on p.id = v.property_id
      where v.owner_id = ${agentId} and u.id <> ${agentId}
    ) s
    where not exists (select 1 from crm_contacts c where c.owner_id = ${agentId} and c.user_id = s.user_id)
    order by last_at desc
    limit 200
  `);
  // Collapse to one suggestion per person, keeping the most recent engagement.
  const byUser = new Map<number, { userId: number; name: string; phone: string; sources: Set<string>; properties: Map<number, string>; lastAt: Date }>();
  for (const r of rows.rows) {
    const cur = byUser.get(r.user_id) ?? { userId: r.user_id, name: r.name, phone: r.phone, sources: new Set<string>(), properties: new Map<number, string>(), lastAt: new Date(0) };
    cur.sources.add(r.source);
    cur.properties.set(r.property_id, r.property_title);
    if (new Date(r.last_at) > cur.lastAt) cur.lastAt = new Date(r.last_at);
    byUser.set(r.user_id, cur);
  }
  return [...byUser.values()].sort((a, b) => +b.lastAt - +a.lastAt).map((s) => ({
    userId: s.userId,
    name: s.name,
    phone: s.phone,
    sources: [...s.sources],
    propertyIds: [...s.properties.keys()],
    propertyTitles: [...s.properties.values()],
    lastAt: s.lastAt,
  }));
}

/** Property ids that belong to this agent (directly owned). */
export async function myPropertyIds(userId: number, ids: number[]): Promise<number[]> {
  if (ids.length === 0) return [];
  const rows = await db.select({ id: properties.id }).from(properties).where(and(eq(properties.userId, userId), inArray(properties.id, ids)));
  return rows.map((r) => r.id);
}

/** Case files the user may link: their own, or those of an agency they own. */
export async function myCaseFileIds(userId: number, ids: number[]): Promise<number[]> {
  if (ids.length === 0) return [];
  const rows = await db.execute<{ id: number }>(sql`
    select cf.id from case_files cf
    where cf.id in (${sql.join(ids.map((id) => sql`${id}`), sql`, `)})
      and (cf.owner_user_id = ${userId} or cf.agency_id in (select a.id from agencies a where a.owner_id = ${userId}))
  `);
  return rows.rows.map((r) => r.id);
}
