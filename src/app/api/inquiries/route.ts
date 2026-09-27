import { NextResponse } from "next/server";
import { db } from "@/db";
import { cities, categories, inquiries, inquiryResponses, properties, smsLogs, users } from "@/db/schema";
import { and, desc, eq, sql } from "drizzle-orm";
import { sendTemplateSms } from "@/lib/sms";
import { notify } from "@/lib/notifications";
import { formatJalali } from "@/lib/jalali";

export const dynamic = "force-dynamic";

// GET ?id=n  → get inquiry with responses
// GET       → list latest
export async function GET(req: Request) {
  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  if (id) {
    const [inq] = await db.select().from(inquiries).where(eq(inquiries.id, Number(id))).limit(1);
    if (!inq) return NextResponse.json({ ok: false, error: "پیدا نشد" }, { status: 404 });
    const resps = await db
      .select({
        resp: inquiryResponses,
        prop: properties,
      })
      .from(inquiryResponses)
      .leftJoin(properties, eq(inquiryResponses.propertyId, properties.id))
      .where(eq(inquiryResponses.inquiryId, inq.id))
      .orderBy(desc(inquiryResponses.createdAt));
    return NextResponse.json({ ok: true, inquiry: inq, responses: resps });
  }
  const list = await db.select().from(inquiries).orderBy(desc(inquiries.createdAt)).limit(20);
  return NextResponse.json({ ok: true, inquiries: list });
}

// POST { requesterName, requesterPhone, cityId, checkIn, checkOut, guests, budget, needs }
export async function POST(req: Request) {
  const data = (await req.json().catch(() => null)) as {
    requesterName?: string;
    requesterPhone?: string;
    cityId?: number;
    checkIn?: string;
    checkOut?: string;
    guests?: number;
    budget?: number;
    needs?: string;
  } | null;
  if (!data?.requesterName || !data.requesterPhone || !data.cityId || !data.checkIn || !data.checkOut) {
    return NextResponse.json({ ok: false, error: "اطلاعات ناقص" }, { status: 400 });
  }
  const [city] = await db.select().from(cities).where(eq(cities.id, data.cityId)).limit(1);
  if (!city) return NextResponse.json({ ok: false, error: "شهر یافت نشد" }, { status: 400 });

  // find candidate daily rental properties in the same city
  const candidates = await db
    .select({ prop: properties, cat: categories })
    .from(properties)
    .innerJoin(categories, eq(properties.categoryId, categories.id))
    .where(and(eq(properties.cityId, city.id), eq(categories.dealType, "daily"), eq(properties.status, "published")));

  const [inq] = await db
    .insert(inquiries)
    .values({
      requesterName: data.requesterName,
      requesterPhone: data.requesterPhone,
      cityId: city.id,
      checkIn: new Date(data.checkIn),
      checkOut: new Date(data.checkOut),
      guests: data.guests ?? 1,
      budget: data.budget ?? null,
      needs: data.needs ?? null,
      notifiedCount: candidates.length,
    })
    .returning();

  // Real SMS + push notification to each candidate host
  const notifiedUserIds = new Set<number>();
  for (const c of candidates.slice(0, 30)) {
    if (!c.prop.userId || notifiedUserIds.has(c.prop.userId)) continue;
    notifiedUserIds.add(c.prop.userId);
    const [u] = await db.select().from(users).where(eq(users.id, c.prop.userId)).limit(1);
    if (!u) continue;
    // SMS via template
    await sendTemplateSms("inquiry_new_for_host", u.phone, {
      hostName: u.name,
      cityName: city.name,
      checkIn: formatJalali(new Date(data.checkIn)),
      checkOut: formatJalali(new Date(data.checkOut)),
      guests: data.guests ?? 1,
      inquiryUrl: `/host/inquiries/${inq.id}`,
    });
    // Push + in-app
    await notify({
      userId: u.id, kind: "inquiry",
      title: "🎯 استعلام جدید رزرو",
      body: `مسافری برای ${city.name} از ${formatJalali(new Date(data.checkIn))} تا ${formatJalali(new Date(data.checkOut))} (${data.guests ?? 1} نفر) درخواست داده — پیشنهاد قیمت دهید.`,
      url: `/host/inquiries/${inq.id}`, icon: "🎯",
    });
  }
  void smsLogs;

  return NextResponse.json({ ok: true, id: inq.id, notified: notifiedUserIds.size, quickResponses: 0 });
}

// Increment view counter for demo
export async function PATCH(req: Request) {
  const { id } = await req.json();
  await db.update(inquiries).set({ notifiedCount: sql`${inquiries.notifiedCount} + 1` }).where(eq(inquiries.id, id));
  return NextResponse.json({ ok: true });
}
