import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { properties } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { renewPropertyExpiry } from "@/lib/property-renewal";

export const dynamic = "force-dynamic";

/** POST /api/admin/properties/:id/renew — admin-only, package-independent. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست." }, { status: 403 });
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id < 1) return NextResponse.json({ ok: false, error: "شناسه آگهی نامعتبر است." }, { status: 400 });

  const data = (await req.json().catch(() => null)) as { days?: number; until?: string; reason?: string } | null;
  if (!data) return NextResponse.json({ ok: false, error: "درخواست نامعتبر است." }, { status: 400 });
  const until = typeof data.until === "string" && data.until ? new Date(data.until) : undefined;
  if (until && Number.isNaN(until.getTime())) return NextResponse.json({ ok: false, error: "تاریخ انقضای جدید معتبر نیست." }, { status: 400 });

  const [property] = await db.select().from(properties).where(eq(properties.id, id)).limit(1);
  if (!property) return NextResponse.json({ ok: false, error: "آگهی پیدا نشد." }, { status: 404 });

  const result = await renewPropertyExpiry(property, {
    days: typeof data.days === "number" ? data.days : undefined,
    until,
    reason: typeof data.reason === "string" ? data.reason : undefined,
  }, admin.id);
  if (!result.ok) return NextResponse.json({ ok: false, error: result.error }, { status: result.status });
  return NextResponse.json({
    ok: true, property: result.property,
    previousExpiresAt: result.previousExpiresAt, restored: result.restored,
  });
}
