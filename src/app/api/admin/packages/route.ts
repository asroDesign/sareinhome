import { NextResponse } from "next/server";
import { db } from "@/db";
import { packages } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

const str = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);
const int = (v: unknown, min = 0) => (typeof v === "number" && Number.isSafeInteger(v) && v >= min ? v : undefined);
const bool = (v: unknown) => (typeof v === "boolean" ? v : undefined);
const intOrNull = (v: unknown) => (v === null ? null : int(v));

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست" }, { status: 403 });

  const data = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  // Allowlist only — never mass-assign the raw request body (id, createdAt, ...).
  const payload: Record<string, unknown> = {};
  const slug = str(data?.slug, 80); if (slug) payload.slug = slug;
  const name = str(data?.name, 120); if (name) payload.name = name;
  const price = int(data?.price, 1); if (price !== undefined) payload.price = price;
  const durationDays = int(data?.durationDays, 1); if (durationDays !== undefined) payload.durationDays = durationDays;
  const description = str(data?.description, 5000); if (description) payload.description = description;
  for (const key of ["taxPercent", "discountPercent", "maxListings", "maxImages", "maxVideos", "priorityBoost"] as const) {
    const v = int(data?.[key]); if (v !== undefined) payload[key] = v;
  }
  for (const key of ["allowVirtualTour", "allow3dFile", "allowFeatured", "allowUrgent", "allowLadder", "allowColored", "allowHomeFeature", "allowSlider", "isActive"] as const) {
    const v = bool(data?.[key]); if (v !== undefined) payload[key] = v;
  }
  for (const key of ["maxCalls", "maxChats", "maxViews"] as const) {
    const v = intOrNull(data?.[key]); if (v !== undefined) payload[key] = v;
  }
  if (!payload.slug || !payload.name || payload.price === undefined || payload.durationDays === undefined) {
    return NextResponse.json({ ok: false, error: "اسلاگ، نام، قیمت و مدت پکیج الزامی است." }, { status: 400 });
  }
  try {
    const [row] = await db.insert(packages).values(payload as typeof packages.$inferInsert).returning();
    return NextResponse.json({ ok: true, package: row });
  } catch {
    return NextResponse.json({ ok: false, error: "این slug قبلاً استفاده شده" }, { status: 409 });
  }
}
