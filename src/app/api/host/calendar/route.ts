import { NextResponse } from "next/server";
import { db } from "@/db";
import { bookingPricing, categories, properties } from "@/db/schema";
import { and, eq, gte, lte, sql } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { hostCanOperate } from "@/lib/host-access";

export const dynamic = "force-dynamic";

async function authorize(propertyId: number) {
  const user = await getSessionUser();
  if (!user) return { ok: false as const, status: 401, error: "لطفاً وارد شوید" };
  const [joined] = await db.select({ property: properties, dealType: categories.dealType }).from(properties).innerJoin(categories, eq(properties.categoryId, categories.id)).where(eq(properties.id, propertyId)).limit(1);
  const prop = joined?.property;
  if (!prop) return { ok: false as const, status: 404, error: "ملک یافت نشد" };
  if (joined.dealType !== "daily" || prop.status !== "published" || !prop.dailyPrice || prop.dailyPrice <= 0) return { ok: false as const, status: 400, error: "تقویم فقط برای اقامتگاه‌های فعالِ اجاره روزانه است." };
  if (user.role !== "admin" && prop.userId !== user.id) return { ok: false as const, status: 403, error: "دسترسی مجاز نیست" };
  if (user.role !== "admin" && !(await hostCanOperate(user.id))) return { ok: false as const, status: 403, error: "تا تأیید احراز هویت میزبان امکان ویرایش تقویم نیست." };
  return { ok: true as const, user, prop };
}

// GET ?propertyId=n&from=YYYY-MM-DD&to=YYYY-MM-DD → per-date overrides
export async function GET(req: Request) {
  const url = new URL(req.url);
  const propertyId = Number(url.searchParams.get("propertyId") ?? 0);
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  if (!propertyId) return NextResponse.json({ ok: false }, { status: 400 });

  const auth = await authorize(propertyId);
  if (!auth.ok) return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status });

  const wheres = [eq(bookingPricing.propertyId, propertyId)];
  if (from) wheres.push(gte(bookingPricing.date, from));
  if (to) wheres.push(lte(bookingPricing.date, to));
  const rows = await db.select().from(bookingPricing).where(and(...wheres));
  return NextResponse.json({ ok: true, defaultPrice: auth.prop.dailyPrice, overrides: rows });
}

// POST { propertyId, dates: string[], price?, isBlocked?, requiresApproval?, commissionOnly?, note? }
export async function POST(req: Request) {
  const data = (await req.json().catch(() => null)) as {
    propertyId?: number; dates?: string[]; price?: number; isBlocked?: boolean;
    requiresApproval?: boolean; commissionOnly?: boolean; note?: string;
  } | null;
  if (!data?.propertyId || !data.dates?.length) return NextResponse.json({ ok: false, error: "پارامتر ناقص" }, { status: 400 });

  const auth = await authorize(data.propertyId);
  if (!auth.ok) return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status });

  const dates = [...new Set(data.dates)];
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const validDate = (d: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
    const parsed = new Date(`${d}T00:00:00Z`);
    return Number.isFinite(+parsed) && parsed.toISOString().slice(0, 10) === d;
  };
  if (dates.length > 366 || dates.some((d) => !validDate(d) || d < today)
    || (data.price !== undefined && (!Number.isSafeInteger(data.price) || data.price < 0))
    || [data.isBlocked, data.requiresApproval, data.commissionOnly].some((v) => v !== undefined && typeof v !== "boolean")
    || (data.note !== undefined && data.note !== null && (typeof data.note !== "string" || data.note.length > 240))) {
    return NextResponse.json({ ok: false, error: "تاریخ‌ها یا مقادیر تقویم معتبر نیستند (حداکثر ۳۶۶ روز)." }, { status: 400 });
  }
  const rows: (typeof bookingPricing.$inferInsert)[] = dates.map((d) => ({
    propertyId: data.propertyId!,
    date: d,
    price: data.price ?? auth.prop.dailyPrice ?? 0,
    isBlocked: data.isBlocked ?? false,
    requiresApproval: data.requiresApproval ?? false,
    commissionOnly: data.commissionOnly ?? false,
    note: data.note ?? null,
  }));

  await db
    .insert(bookingPricing)
    .values(rows)
    .onConflictDoUpdate({
      target: [bookingPricing.propertyId, bookingPricing.date],
      set: {
        price: sql`excluded.price`,
        isBlocked: sql`excluded.is_blocked`,
        requiresApproval: sql`excluded.requires_approval`,
        commissionOnly: sql`excluded.commission_only`,
        note: sql`excluded.note`,
      },
    });
  return NextResponse.json({ ok: true, updated: rows.length });
}

// DELETE ?propertyId=n&date=YYYY-MM-DD
export async function DELETE(req: Request) {
  const url = new URL(req.url);
  const propertyId = Number(url.searchParams.get("propertyId") ?? 0);
  const date = url.searchParams.get("date") ?? "";
  const parsedDate = new Date(`${date}T00:00:00Z`);
  if (!propertyId || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(+parsedDate) || parsedDate.toISOString().slice(0, 10) !== date) return NextResponse.json({ ok: false }, { status: 400 });
  const auth = await authorize(propertyId);
  if (!auth.ok) return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status });
  await db.delete(bookingPricing).where(and(eq(bookingPricing.propertyId, propertyId), eq(bookingPricing.date, date)));
  return NextResponse.json({ ok: true });
}
