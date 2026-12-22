import { NextResponse } from "next/server";
import { db } from "@/db";
import { featureDefinitions } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست" }, { status: 403 });

  const { id } = await params;
  if (!Number.isSafeInteger(Number(id))) return NextResponse.json({ ok: false, error: "شناسه نامعتبر است." }, { status: 400 });
  const data = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  // Allowlist only — never mass-assign the raw request body.
  const patch: Record<string, unknown> = {};
  if (typeof data?.key === "string" && data.key.trim()) patch.key = data.key.trim().slice(0, 60);
  if (typeof data?.label === "string" && data.label.trim()) patch.label = data.label.trim().slice(0, 120);
  if (typeof data?.groupName === "string" && data.groupName.trim()) patch.groupName = data.groupName.trim().slice(0, 60);
  if (typeof data?.icon === "string" && data.icon.trim()) patch.icon = data.icon.trim().slice(0, 8);
  if (typeof data?.sortOrder === "number" && Number.isSafeInteger(data.sortOrder) && data.sortOrder >= 0) patch.sortOrder = data.sortOrder;
  if (!Object.keys(patch).length) return NextResponse.json({ ok: false, error: "فیلدی برای به‌روزرسانی ارسال نشده است." }, { status: 400 });
  const [row] = await db.update(featureDefinitions).set(patch as typeof featureDefinitions.$inferInsert).where(eq(featureDefinitions.id, Number(id))).returning();
  if (!row) return NextResponse.json({ ok: false, error: "ویژگی پیدا نشد." }, { status: 404 });
  return NextResponse.json({ ok: true, feature: row });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست" }, { status: 403 });

  const { id } = await params;
  await db.delete(featureDefinitions).where(eq(featureDefinitions.id, Number(id)));
  return NextResponse.json({ ok: true });
}
