import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { properties } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { bookedInstants, ownerRules } from "@/lib/viewing-db";
import { openSlots } from "@/lib/viewing-slots";

export const dynamic = "force-dynamic";

// GET ?propertyId=… → open visiting slots of the listing owner for the next 14 Tehran days.
export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "برای مشاهدهٔ زمان‌های آزاد وارد شوید." }, { status: 401 });
  const propertyId = Number(new URL(req.url).searchParams.get("propertyId"));
  if (!Number.isSafeInteger(propertyId) || propertyId < 1) return NextResponse.json({ ok: false, error: "آگهی نامعتبر است." }, { status: 400 });

  const [property] = await db.select({ userId: properties.userId }).from(properties).where(eq(properties.id, propertyId)).limit(1);
  if (!property?.userId) return NextResponse.json({ ok: false, error: "آگهی پیدا نشد." }, { status: 404 });

  const now = new Date();
  const rules = await ownerRules(property.userId);
  const slots = openSlots(rules, now, await bookedInstants(property.userId, now));
  return NextResponse.json({ ok: true, hasRules: rules.length > 0, slots });
}
