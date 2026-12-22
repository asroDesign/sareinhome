import { NextResponse } from "next/server";
import { eq, lt } from "drizzle-orm";
import { db } from "@/db";
import { properties } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { renewPropertiesBulk } from "@/lib/property-renewal";

export const dynamic = "force-dynamic";

/** POST /api/admin/properties/renew-bulk — renew by explicit ids or by expiry state. */
export async function POST(req: Request) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست." }, { status: 403 });

  const data = (await req.json().catch(() => null)) as {
    days?: number; until?: string; reason?: string;
    ids?: number[]; scope?: "expired" | "archived";
  } | null;
  if (!data) return NextResponse.json({ ok: false, error: "درخواست نامعتبر است." }, { status: 400 });
  const until = typeof data.until === "string" && data.until ? new Date(data.until) : undefined;
  if (until && Number.isNaN(until.getTime())) return NextResponse.json({ ok: false, error: "تاریخ انقضای جدید معتبر نیست." }, { status: 400 });
  if (typeof data.days !== "number" && !until) return NextResponse.json({ ok: false, error: "مدت تمدید یا تاریخ انقضای جدید را مشخص کنید." }, { status: 400 });

  let ids: number[] = Array.isArray(data.ids) ? data.ids.filter((n) => Number.isSafeInteger(n) && n > 0) : [];
  if (!ids.length && data.scope === "expired") {
    const rows = await db.select({ id: properties.id }).from(properties)
      .where(lt(properties.expiresAt, new Date())).limit(200);
    ids = rows.map((r) => r.id);
  } else if (!ids.length && data.scope === "archived") {
    const rows = await db.select({ id: properties.id }).from(properties)
      .where(eq(properties.status, "archived")).limit(200);
    ids = rows.map((r) => r.id);
  }
  if (!ids.length) return NextResponse.json({ ok: false, error: "آگهی‌ای برای تمدید انتخاب نشده است." }, { status: 400 });
  if (ids.length > 200) return NextResponse.json({ ok: false, error: "حداکثر ۲۰۰ آگهی در یک درخواست." }, { status: 400 });

  const result = await renewPropertiesBulk(ids, {
    days: typeof data.days === "number" ? data.days : undefined,
    until,
    reason: typeof data.reason === "string" ? data.reason : undefined,
  }, admin.id);
  return NextResponse.json({ ok: true, ...result });
}
