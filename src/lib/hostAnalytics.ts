import { db } from "@/db";
import {
  bookings, cities, hostAnalytics, inquiries, inquiryResponses, properties, users,
} from "@/db/schema";
import { and, eq, inArray, sql } from "drizzle-orm";

export type HostAnalyticsRow = typeof hostAnalytics.$inferSelect;

/**
 * Compute + persist analytics snapshot for every host that has at least one
 * daily-rental property. Also updates the loyalty tier & priority boost.
 * Called on-demand by the admin analytics page (or via cron).
 */
export async function recomputeHostAnalytics(cityId?: number): Promise<{ updated: number }> {
  // 1. Find all hosts with daily-rental properties
  const hosts = await db
    .select({
      userId: properties.userId,
      userName: users.name,
      cityId: properties.cityId,
    })
    .from(properties)
    .innerJoin(users, eq(properties.userId, users.id))
    .where(and(
      sql`${properties.userId} is not null`,
      cityId ? eq(properties.cityId, cityId) : sql`1=1`,
    ))
    .groupBy(properties.userId, users.name, properties.cityId);

  // Group unique host+city pairs
  const uniqueHosts = new Map<string, { userId: number; cityId: number | null }>();
  for (const h of hosts) {
    if (!h.userId) continue;
    uniqueHosts.set(`${h.userId}-${h.cityId ?? "any"}`, { userId: h.userId, cityId: h.cityId });
  }

  // 2. City-level averages for competitiveness scoring
  const cityAvgs = new Map<number, number>();
  const cityAvgRows = await db.execute<{ cityId: number; avg: number }>(sql`
    select p.city_id as "cityId", avg(r.offer_price)::bigint::int as avg
    from inquiry_responses r
    join properties p on p.id = r.property_id
    where p.city_id is not null
    group by p.city_id
  `);
  for (const r of cityAvgRows.rows) cityAvgs.set(r.cityId, r.avg);

  let updated = 0;

  for (const [, { userId, cityId: hostCityId }] of uniqueHosts) {
    // Response metrics (host as responder)
    const [respStats] = await db.execute<{
      responded: number; avgSeconds: number | null; fastest: number | null; avgOffer: number | null;
    }>(sql`
      select
        count(distinct r.inquiry_id)::int as responded,
        avg(extract(epoch from (r.created_at - i.created_at)))::int as "avgSeconds",
        min(extract(epoch from (r.created_at - i.created_at)))::int as fastest,
        avg(r.offer_price)::bigint::int as "avgOffer"
      from inquiry_responses r
      join inquiries i on i.id = r.inquiry_id
      join properties p on p.id = r.property_id
      where p.user_id = ${userId}
        ${hostCityId ? sql`and p.city_id = ${hostCityId}` : sql``}
    `).then((r) => r.rows);

    // Inquiries eligible (in the host's city)
    const [inqCount] = await db.execute<{ total: number }>(sql`
      select count(distinct i.id)::int as total
      from inquiries i
      where i.city_id = ${hostCityId ?? 0}
    `).then((r) => r.rows);

    // Booking stats
    const [bookStats] = await db.execute<{ confirmed: number; cancelled: number; revenue: number }>(sql`
      select
        count(*) filter (where status in ('confirmed', 'completed'))::int as confirmed,
        count(*) filter (where status = 'cancelled')::int as cancelled,
        coalesce(sum(host_share) filter (where status in ('confirmed', 'completed')), 0)::bigint::int as revenue
      from bookings b
      where b.host_id = ${userId}
    `).then((r) => r.rows);

    const inquiriesReceived = inqCount?.total ?? 0;
    const inquiriesResponded = respStats?.responded ?? 0;
    const responseRate = inquiriesReceived > 0 ? inquiriesResponded / inquiriesReceived : 0;

    // ─── Scores ────────────────────────────────────────────────
    // Response score: faster + higher response rate = better (0-100)
    let responseScore = 50;
    if (respStats?.avgSeconds && respStats.avgSeconds > 0) {
      // < 10min = 100, < 1h = 80, < 6h = 60, < 24h = 40, > 24h = 20
      const mins = respStats.avgSeconds / 60;
      if (mins < 10) responseScore = 100;
      else if (mins < 60) responseScore = 85;
      else if (mins < 360) responseScore = 70;
      else if (mins < 1440) responseScore = 50;
      else responseScore = 30;
      responseScore = Math.round(responseScore * (0.5 + responseRate * 0.5));
    } else if (inquiriesReceived > 0) {
      responseScore = Math.round(30 + responseRate * 40);
    }

    // Price competitiveness: how close host's avg offer is to city avg
    const cityAvg = hostCityId ? cityAvgs.get(hostCityId) : null;
    let priceCompetitivenessScore = 50;
    if (respStats?.avgOffer && cityAvg) {
      const ratio = respStats.avgOffer / cityAvg;
      if (ratio <= 0.85) priceCompetitivenessScore = 100;
      else if (ratio <= 0.95) priceCompetitivenessScore = 85;
      else if (ratio <= 1.05) priceCompetitivenessScore = 70;
      else if (ratio <= 1.2) priceCompetitivenessScore = 50;
      else priceCompetitivenessScore = 30;
    }

    // Reliability: confirmed / (confirmed + cancelled)
    const totalActions = (bookStats?.confirmed ?? 0) + (bookStats?.cancelled ?? 0);
    const reliabilityScore = totalActions > 0
      ? Math.round(((bookStats?.confirmed ?? 0) / totalActions) * 100)
      : 50;

    // Loyalty = weighted composite
    const loyaltyScore = Math.round(
      responseScore * 0.35 +
      priceCompetitivenessScore * 0.30 +
      reliabilityScore * 0.25 +
      Math.min(30, inquiriesResponded * 3) * 0.10 * 100 / 100
    );

    let loyaltyTier: "bronze" | "silver" | "gold" | "platinum" = "bronze";
    let priorityBoost = 0;
    let isFeatured = false;
    if (loyaltyScore >= 90) { loyaltyTier = "platinum"; priorityBoost = 15; isFeatured = true; }
    else if (loyaltyScore >= 75) { loyaltyTier = "gold"; priorityBoost = 10; isFeatured = true; }
    else if (loyaltyScore >= 60) { loyaltyTier = "silver"; priorityBoost = 5; }
    else { loyaltyTier = "bronze"; priorityBoost = 0; }

    const values = {
      userId, cityId: hostCityId,
      inquiriesReceived, inquiriesResponded,
      avgResponseSeconds: respStats?.avgSeconds ?? null,
      fastestResponseSeconds: respStats?.fastest ?? null,
      bookingsConfirmed: bookStats?.confirmed ?? 0,
      bookingsCancelled: bookStats?.cancelled ?? 0,
      totalRevenue: bookStats?.revenue ?? 0,
      avgOfferPrice: respStats?.avgOffer ?? null,
      cityAvgOfferPrice: cityAvg ?? null,
      priceCompetitivenessScore, responseScore, reliabilityScore,
      loyaltyScore, loyaltyTier, priorityBoost, isFeatured,
      computedAt: new Date(),
    };

    await db.insert(hostAnalytics).values(values).onConflictDoUpdate({
      target: hostAnalytics.userId,
      set: values,
    });

    updated++;
  }

  void inquiries; void inquiryResponses; void cities;
  return { updated };
}
