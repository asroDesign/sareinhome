import { and, eq, inArray, lt, or, gt } from "drizzle-orm";
import { db } from "@/db";
import { bookingPricing, bookings, categories, properties } from "@/db/schema";

export type InquiryMatch = {
  propertyId: number;
  propertyTitle: string;
  hostId: number;
  dailyPrice: number | null;
};

/** Finds published daily stays that fit the party and have no blocked or held night. */
export async function findAvailableInquiryMatches(input: {
  cityId: number;
  checkIn: Date;
  checkOut: Date;
  guests: number;
}): Promise<InquiryMatch[]> {
  const listed = await db.select({ id: properties.id, title: properties.title, hostId: properties.userId,
    dailyPrice: properties.dailyPrice, maxGuests: properties.maxGuests })
    .from(properties).innerJoin(categories, eq(properties.categoryId, categories.id))
    .where(and(eq(properties.cityId, input.cityId), eq(categories.dealType, "daily"), eq(properties.status, "published")));
  const possible = listed.filter((p) => p.hostId !== null && (p.maxGuests === null || p.maxGuests >= input.guests));
  if (!possible.length) return [];

  const propertyIds = possible.map((p) => p.id);
  const nights = Math.round((input.checkOut.getTime() - input.checkIn.getTime()) / 86_400_000);
  const dates = Array.from({ length: nights }, (_, i) => {
    const day = new Date(input.checkIn);
    day.setUTCDate(day.getUTCDate() + i);
    return day.toISOString().slice(0, 10);
  });
  const [calendar, conflicts] = await Promise.all([
    db.select({ propertyId: bookingPricing.propertyId, date: bookingPricing.date, isBlocked: bookingPricing.isBlocked })
      .from(bookingPricing).where(and(inArray(bookingPricing.propertyId, propertyIds), inArray(bookingPricing.date, dates))),
    db.select({ propertyId: bookings.propertyId }).from(bookings).where(and(
      inArray(bookings.propertyId, propertyIds),
      or(eq(bookings.status, "confirmed"), and(eq(bookings.status, "pending"), gt(bookings.createdAt, new Date(Date.now() - 15 * 60 * 1000)))),
      lt(bookings.checkIn, input.checkOut), gt(bookings.checkOut, input.checkIn),
    )),
  ]);
  const blocked = new Set(calendar.filter((day) => day.isBlocked).map((day) => `${day.propertyId}:${day.date}`));
  const reserved = new Set(conflicts.map((booking) => booking.propertyId));

  return possible.filter((property) => !reserved.has(property.id) && !dates.some((date) => blocked.has(`${property.id}:${date}`)))
    .map((property) => ({ propertyId: property.id, propertyTitle: property.title, hostId: property.hostId!, dailyPrice: property.dailyPrice }));
}
