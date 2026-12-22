import { NextResponse } from "next/server";
import { db } from "@/db";
import { packages } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

const str = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);
const int = (v: unknown, min = 0) => (typeof v === "number" && Number.isSafeInteger(v) && v >= min ? v : undefined);
const bool = (v: unknown) => (typeof v === "boolean" ? v : undefined);
const intOrNull = (v: unknown) => (v === null ? null : int(v));

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست" }, { status: 403 });

  const { id } = await params;
  if (!Number.isSafeInteger(Number(id))) return NextResponse.json({ ok: false, error: "شناسه نامعتبر است." }, { status: 400 });
  const data = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  // Allowlist only — never mass-assign the raw request body (id, createdAt, ...).
  const patch: Record<string, unknown> = {};
  const slug = str(data?.slug, 80); if (slug) patch.slug = slug;
  const name = str(data?.name, 120); if (name) patch.name = name;
  const price = int(data?.price, 1); if (price !== undefined) patch.price = price;
  const durationDays = int(data?.durationDays, 1); if (durationDays !== undefined) patch.durationDays = durationDays;
  const description = str(data?.description, 5000); if (description) patch.description = description;
  for (const key of ["taxPercent", "discountPercent", "maxListings", "maxImages", "maxVideos", "priorityBoost"] as const) {
    const v = int(data?.[key]); if (v !== undefined) patch[key] = v;
  }
  for (const key of ["allowVirtualTour", "allow3dFile", "allowFeatured", "allowUrgent", "allowLadder", "allowColored", "allowHomeFeature", "allowSlider", "isActive"] as const) {
    const v = bool(data?.[key]); if (v !== undefined) patch[key] = v;
  }
  for (const key of ["maxCalls", "maxChats", "maxViews"] as const) {
    const v = intOrNull(data?.[key]); if (v !== undefined) patch[key] = v;
  }
  if (!Object.keys(patch).length) return NextResponse.json({ ok: false, error: "فیلدی برای به‌روزرسانی ارسال نشده است." }, { status: 400 });
  const [row] = await db.update(packages).set(patch as typeof packages.$inferInsert).where(eq(packages.id, Number(id))).returning();
  if (!row) return NextResponse.json({ ok: false, error: "پکیج پیدا نشد." }, { status: 404 });
  return NextResponse.json({ ok: true, package: row });
}
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست" }, { status: 403 });

  const { id } = await params;
  await db.delete(packages).where(eq(packages.id, Number(id)));
  return NextResponse.json({ ok: true });
}
