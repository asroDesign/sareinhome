import { NextResponse } from "next/server";
import { db } from "@/db";
import { bookings, categories, properties, reviews } from "@/db/schema";
import { and, desc, eq, inArray, lte } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { filterText, getBannedWords } from "@/lib/extraSeed";

export const dynamic = "force-dynamic";

// GET ?propertyId=n — list reviews for a property
export async function GET(req: Request) {
  const url = new URL(req.url);
  const propertyId = Number(url.searchParams.get("propertyId") ?? 0);
  if (!propertyId) return NextResponse.json({ ok: false }, { status: 400 });
  const rows = await db.select().from(reviews).where(eq(reviews.propertyId, propertyId)).orderBy(desc(reviews.createdAt));
  return NextResponse.json({ ok: true, reviews: rows });
}

// POST { propertyId, rating, comment } — must be logged in AND have a booking
export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "برای ثبت نظر وارد شوید" }, { status: 401 });

  const data = (await req.json().catch(() => null)) as {
    propertyId?: number; rating?: number; comment?: string;
  } | null;
  if (!data?.propertyId || !data.rating || !data.comment) {
    return NextResponse.json({ ok: false, error: "اطلاعات ناقص" }, { status: 400 });
  }
  if (data.rating < 1 || data.rating > 5) return NextResponse.json({ ok: false, error: "امتیاز باید بین ۱ تا ۵ باشد" }, { status: 400 });
  if (data.comment.trim().length < 10) return NextResponse.json({ ok: false, error: "متن نظر باید حداقل ۱۰ کاراکتر باشد" }, { status: 400 });

  // Category check — only daily-rental properties allow verified reviews
  const [prop] = await db
    .select({ p: properties, dealType: categories.dealType })
    .from(properties)
    .innerJoin(categories, eq(properties.categoryId, categories.id))
    .where(eq(properties.id, data.propertyId))
    .limit(1);
  if (!prop) return NextResponse.json({ ok: false, error: "ملک یافت نشد" }, { status: 404 });

  // Must have a past booking (checkOut <= now) for this user & property
  if (prop.dealType === "daily") {
    const past = await db
      .select({ id: bookings.id })
      .from(bookings)
      .where(and(
        eq(bookings.propertyId, data.propertyId),
        eq(bookings.guestPhone, user.phone),
        inArray(bookings.status, ["confirmed", "completed"]),
        lte(bookings.checkOut, new Date()),
      ))
      .limit(1);
    if (past.length === 0) {
      return NextResponse.json({ ok: false, error: "فقط مسافرانی که در این اقامتگاه رزرو داشته‌اند می‌توانند نظر ثبت کنند" }, { status: 403 });
    }
  }

  // Duplicate check
  const [dup] = await db.select().from(reviews).where(and(eq(reviews.propertyId, data.propertyId), eq(reviews.userId, user.id))).limit(1);
  if (dup) return NextResponse.json({ ok: false, error: "شما قبلاً برای این ملک نظر ثبت کرده‌اید" }, { status: 409 });

  // Filter banned words in comment
  const banned = await getBannedWords("all");
  const { filtered } = filterText(data.comment, banned);

  const [row] = await db.insert(reviews).values({
    propertyId: data.propertyId,
    userId: user.id,
    authorName: user.name,
    rating: data.rating,
    comment: filtered,
    isVerified: true, // verified via booking
  }).returning();

  return NextResponse.json({ ok: true, review: row });
}
