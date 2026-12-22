import { NextResponse } from "next/server";
import { db } from "@/db";
import { discountCodes } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست" }, { status: 403 });

  const { id } = await params;
  if (!Number.isSafeInteger(Number(id))) return NextResponse.json({ ok: false, error: "شناسه نامعتبر است." }, { status: 400 });
  const data = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  // Allowlist only — never mass-assign the raw request body (id, usedCount, ...).
  const patch: Record<string, unknown> = {};
  if (typeof data?.code === "string" && data.code.trim()) patch.code = data.code.trim().slice(0, 40);
  if (data?.kind === "percent" || data?.kind === "fixed") patch.kind = data.kind;
  if (typeof data?.amount === "number" && Number.isSafeInteger(data.amount) && data.amount > 0) patch.amount = data.amount;
  if (typeof data?.usageLimit === "number" && Number.isSafeInteger(data.usageLimit) && data.usageLimit > 0) patch.usageLimit = data.usageLimit;
  if (typeof data?.minPurchase === "number" && Number.isSafeInteger(data.minPurchase) && data.minPurchase >= 0) patch.minPurchase = data.minPurchase;
  if (typeof data?.maxDiscount === "number" && Number.isSafeInteger(data.maxDiscount) && data.maxDiscount > 0) patch.maxDiscount = data.maxDiscount;
  if (typeof data?.packageId === "number" && Number.isSafeInteger(data.packageId) && data.packageId > 0) patch.packageId = data.packageId;
  if (typeof data?.expiresAt === "string" && !Number.isNaN(Date.parse(data.expiresAt))) patch.expiresAt = new Date(data.expiresAt);
  if (typeof data?.isActive === "boolean") patch.isActive = data.isActive;
  if (!Object.keys(patch).length) return NextResponse.json({ ok: false, error: "فیلدی برای به‌روزرسانی ارسال نشده است." }, { status: 400 });
  const [row] = await db.update(discountCodes).set(patch as typeof discountCodes.$inferInsert).where(eq(discountCodes.id, Number(id))).returning();
  if (!row) return NextResponse.json({ ok: false, error: "کد تخفیف پیدا نشد." }, { status: 404 });
  return NextResponse.json({ ok: true, code: row });
}
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست" }, { status: 403 });

  const { id } = await params;
  await db.delete(discountCodes).where(eq(discountCodes.id, Number(id)));
  return NextResponse.json({ ok: true });
}
