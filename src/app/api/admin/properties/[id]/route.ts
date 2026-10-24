import { NextResponse } from "next/server";
import { db } from "@/db";
import { properties } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

type Patch = Partial<{
  status: string;
  isFeatured: boolean;
  isVerified: boolean;
  isUrgent: boolean;
  isLadder: boolean;
  price: number | null;
  suggestedPrice: number | null;
  suggestedPricePerMeter: number | null;
  manualPriceOverride: boolean;
  expiresAt: string;
}>;

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست." }, { status: 403 });
  const { id } = await params;
  if (!Number.isSafeInteger(Number(id)) || Number(id) < 1) return NextResponse.json({ ok: false }, { status: 400 });
  const patch = (await req.json().catch(() => null)) as Patch | null;
  if (!patch) return NextResponse.json({ ok: false }, { status: 400 });

  const update: Record<string, unknown> = { ...patch };
  if (patch.expiresAt) update.expiresAt = new Date(patch.expiresAt);

  const [row] = await db.update(properties).set(update).where(eq(properties.id, Number(id))).returning();
  return NextResponse.json({ ok: true, property: row });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست." }, { status: 403 });
  const { id } = await params;
  if (!Number.isSafeInteger(Number(id)) || Number(id) < 1) return NextResponse.json({ ok: false }, { status: 400 });
  await db.delete(properties).where(eq(properties.id, Number(id)));
  return NextResponse.json({ ok: true });
}
