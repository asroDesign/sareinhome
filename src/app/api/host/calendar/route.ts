import { NextResponse } from "next/server";
import { db } from "@/db";
import { bookingPricing, properties } from "@/db/schema";
import { and, eq, gte, lte, sql } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

async function authorize(propertyId: number) {
  const user = await getSessionUser();
  if (!user) return { ok: false as const, status: 401, error: "لطفاً وارد شوید" };
  const [prop] = await db.select().from(properties).where(eq(properties.id, propertyId)).limit(1);
  if (!prop) return { ok: false as const, status: 404, error: "ملک یافت نشد" };
  if (user.role !== "admin" && prop.userId !== user.id) return { ok: false as const, status: 403, error: "دسترسی مجاز نیست" };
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

  const rows: (typeof bookingPricing.$inferInsert)[] = data.dates.map((d) => ({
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
  if (!propertyId || !date) return NextResponse.json({ ok: false }, { status: 400 });
  const auth = await authorize(propertyId);
  if (!auth.ok) return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status });
  await db.delete(bookingPricing).where(and(eq(bookingPricing.propertyId, propertyId), eq(bookingPricing.date, date)));
  return NextResponse.json({ ok: true });
}
