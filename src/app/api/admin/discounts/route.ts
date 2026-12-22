import { NextResponse } from "next/server";
import { db } from "@/db";
import { discountCodes } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست" }, { status: 403 });

  const data = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  // Allowlist only — never mass-assign the raw request body (id, usedCount, ...).
  const payload: Record<string, unknown> = {};
  if (typeof data?.code === "string" && data.code.trim()) payload.code = data.code.trim().slice(0, 40);
  if (data?.kind === "percent" || data?.kind === "fixed") payload.kind = data.kind;
  if (typeof data?.amount === "number" && Number.isSafeInteger(data.amount) && data.amount > 0) payload.amount = data.amount;
  if (typeof data?.usageLimit === "number" && Number.isSafeInteger(data.usageLimit) && data.usageLimit > 0) payload.usageLimit = data.usageLimit;
  if (typeof data?.minPurchase === "number" && Number.isSafeInteger(data.minPurchase) && data.minPurchase > 0) payload.minPurchase = data.minPurchase;
  if (typeof data?.maxDiscount === "number" && Number.isSafeInteger(data.maxDiscount) && data.maxDiscount > 0) payload.maxDiscount = data.maxDiscount;
  if (typeof data?.packageId === "number" && Number.isSafeInteger(data.packageId) && data.packageId > 0) payload.packageId = data.packageId;
  if (typeof data?.expiresAt === "string" && !Number.isNaN(Date.parse(data.expiresAt))) payload.expiresAt = new Date(data.expiresAt);
  if (typeof data?.isActive === "boolean") payload.isActive = data.isActive;
  if (!payload.code || !payload.amount) {
    return NextResponse.json({ ok: false, error: "کد و مبلغ تخفیف الزامی است." }, { status: 400 });
  }
  try {
    const [row] = await db.insert(discountCodes).values(payload as typeof discountCodes.$inferInsert).returning();
    return NextResponse.json({ ok: true, code: row });
  } catch {
    return NextResponse.json({ ok: false, error: "این کد قبلاً ثبت شده" }, { status: 409 });
  }
}
