import { NextResponse } from "next/server";
import { db } from "@/db";
import { cities, inquiries, inquiryResponses, properties } from "@/db/schema";
import { desc, eq, inArray, sql } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { expireStaleInquiries, expireStaleResponses, inquiryRemainingMs, isInquiryAccepting } from "@/lib/inquiry";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false }, { status: 403 });

  await expireStaleInquiries();
  await expireStaleResponses();

  const list = await db
    .select({
      i: inquiries, cityName: cities.name,
      responsesCount: sql<number>`(select count(*)::int from inquiry_responses where inquiry_id = ${inquiries.id})`,
      minOffer: sql<number>`(select min(offer_price)::bigint::int from inquiry_responses where inquiry_id = ${inquiries.id})`,
      maxOffer: sql<number>`(select max(offer_price)::bigint::int from inquiry_responses where inquiry_id = ${inquiries.id})`,
    })
    .from(inquiries)
    .leftJoin(cities, eq(inquiries.cityId, cities.id))
    .orderBy(sql`case when ${inquiries.status} = 'open' then 0 else 1 end`, desc(inquiries.createdAt))
    .limit(100);

  const ids = list.map((r) => r.i.id);
  const responses = ids.length ? await db
    .select({
      r: inquiryResponses, propTitle: properties.title, propSlug: properties.slug,
    })
    .from(inquiryResponses)
    .leftJoin(properties, eq(inquiryResponses.propertyId, properties.id))
    .where(inArray(inquiryResponses.inquiryId, ids))
    .orderBy(desc(inquiryResponses.createdAt))
    : [];

  const [smsCount] = await db.execute<{ total: number }>(sql`
    select count(*)::int as total from sms_logs where template = 'inquiry_new_for_host'
  `).then((r) => r.rows);

  const [stats] = await db.execute<{ open: number; expired: number; total: number; totalResponses: number; totalNotified: number }>(sql`
    select
      (select count(*)::int from inquiries where status = 'open') as open,
      (select count(*)::int from inquiries where status = 'expired') as expired,
      (select count(*)::int from inquiries) as total,
      (select count(*)::int from inquiry_responses) as "totalResponses",
      coalesce((select sum(notified_count)::int from inquiries), 0) as "totalNotified"
  `).then((r) => r.rows);

  const now = Date.now();
  return NextResponse.json({
    ok: true,
    inquiries: list.map((row) => ({
      ...row,
      remainingMs: inquiryRemainingMs(row.i),
      isOpen: isInquiryAccepting(row.i),
    })),
    responses: responses.map((row) => ({
      ...row,
      remainingMs: row.r.expiresAt ? Math.max(0, row.r.expiresAt.getTime() - now) : null,
    })),
    stats: { ...stats, smsTotal: smsCount?.total ?? 0 },
    generatedAt: new Date().toISOString(),
  });
}
