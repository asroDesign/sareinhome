// Matching clients with listings. A listing matches a client when the deal type and city agree,
// and the price for that deal, rooms and area are within what the client asked for.
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { categories, crmContacts, properties } from "@/db/schema";

export type ClientPrefs = {
  dealType: string | null;
  cityId: number | null;
  budgetMax: number | null;
  roomsMin: number | null;
  areaMin: number | null;
};

export type ListingFacts = {
  dealType: string;
  cityId: number | null;
  price: number | null; // price for the listing's own deal type
  rooms: number | null;
  area: number | null;
};

/** The price that counts for a deal: sale price, rent, mortgage deposit or daily price. */
const dealPriceSql = sql`case ${categories.dealType} when 'sale' then ${properties.price} when 'rent' then ${properties.rentPrice} when 'mortgage' then ${properties.mortgagePrice} when 'daily' then ${properties.dailyPrice} end`;

/** Pure rule shared by both directions. Used for listings-to-client matching. */
export function clientMatchesListing(c: ClientPrefs, l: ListingFacts): boolean {
  if (!c.dealType || c.dealType !== l.dealType) return false;
  if (c.cityId && c.cityId !== l.cityId) return false;
  if (c.budgetMax && l.price !== null && l.price > c.budgetMax) return false;
  if (c.roomsMin && (l.rooms ?? 0) < c.roomsMin) return false;
  if (c.areaMin && (l.area ?? 0) < c.areaMin) return false;
  return true;
}

/** Live listings that fit a client's preferences, best first. */
export async function matchPropertiesForClient(c: ClientPrefs, limit = 8) {
  if (!c.dealType) return [];
  const wheres = [
    sql`${properties.status} = 'published' and (${properties.expiresAt} is null or ${properties.expiresAt} > now())`,
    eq(categories.dealType, c.dealType),
  ];
  if (c.cityId) wheres.push(eq(properties.cityId, c.cityId));
  if (c.budgetMax) wheres.push(sql`${dealPriceSql} <= ${c.budgetMax}`);
  if (c.roomsMin) wheres.push(sql`${properties.rooms} >= ${c.roomsMin}`);
  if (c.areaMin) wheres.push(sql`${properties.area} >= ${c.areaMin}`);
  return db
    .select({
      id: properties.id,
      title: properties.title,
      slug: properties.slug,
      isVerified: properties.isVerified,
      price: sql<number | null>`${dealPriceSql}`.mapWith((v) => (v === null ? null : Number(v))),
      rooms: properties.rooms,
      area: properties.area,
    })
    .from(properties)
    .innerJoin(categories, eq(properties.categoryId, categories.id))
    .where(and(...wheres))
    .orderBy(desc(properties.isVerified), desc(properties.id))
    .limit(limit);
}

/** Listing facts needed to match it against clients. */
export async function listingFacts(propertyId: number): Promise<(ListingFacts & { title: string }) | null> {
  const [row] = await db
    .select({
      title: properties.title, cityId: properties.cityId, rooms: properties.rooms, area: properties.area,
      dealType: categories.dealType,
      price: sql<number | null>`${dealPriceSql}`.mapWith((v) => (v === null ? null : Number(v))),
    })
    .from(properties)
    .innerJoin(categories, eq(properties.categoryId, categories.id))
    .where(eq(properties.id, propertyId))
    .limit(1);
  return row ?? null;
}

/** Owner's active clients whose preferences fit this listing. */
export async function clientsForListing(ownerId: number, facts: ListingFacts) {
  const rows = await db
    .select({
      id: crmContacts.id, name: crmContacts.name, category: crmContacts.category,
      dealType: crmContacts.dealType, cityId: crmContacts.cityId, budgetMax: crmContacts.budgetMax,
      roomsMin: crmContacts.roomsMin, areaMin: crmContacts.areaMin,
    })
    .from(crmContacts)
    .where(and(eq(crmContacts.ownerId, ownerId), sql`${crmContacts.category} not in ('won','lost')`))
    .limit(1000);
  return rows.filter((c) => clientMatchesListing(c, facts));
}

/** Owner's active clients with their preferences, for matching many listings at once. */
export async function clientsForListingsSnapshot(ownerId: number) {
  return db
    .select({
      id: crmContacts.id, name: crmContacts.name, dealType: crmContacts.dealType, cityId: crmContacts.cityId,
      budgetMax: crmContacts.budgetMax, roomsMin: crmContacts.roomsMin, areaMin: crmContacts.areaMin,
    })
    .from(crmContacts)
    .where(and(eq(crmContacts.ownerId, ownerId), sql`${crmContacts.category} not in ('won','lost')`))
    .limit(1000);
}
