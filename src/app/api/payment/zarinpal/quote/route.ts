import { NextResponse } from "next/server";
import { db } from "@/db";
import { discountCodes, packages } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

/** Live quote — no side effects. Used by the purchase modal to show a real-time invoice. */
export async function POST(req: Request) {
  const data = (await req.json().catch(() => null)) as { packageId?: number; discountCode?: string | null } | null;
  if (!data?.packageId) return NextResponse.json({ ok: false, error: "پکیج نامعتبر" }, { status: 400 });

  const [pkg] = await db.select().from(packages).where(eq(packages.id, data.packageId)).limit(1);
  if (!pkg) return NextResponse.json({ ok: false, error: "پکیج یافت نشد" }, { status: 404 });

  const basePrice = pkg.price;
  let discount = Math.round((basePrice * pkg.discountPercent) / 100);

  if (data.discountCode) {
    const [code] = await db.select().from(discountCodes).where(eq(discountCodes.code, data.discountCode.toUpperCase())).limit(1);
    if (!code || !code.isActive) return NextResponse.json({ ok: false, error: "کد تخفیف نامعتبر" }, { status: 400 });
    if (code.usageLimit && code.usedCount >= code.usageLimit) return NextResponse.json({ ok: false, error: "ظرفیت کد پر شده" }, { status: 400 });
    if (code.expiresAt && new Date(code.expiresAt).getTime() < Date.now()) return NextResponse.json({ ok: false, error: "کد منقضی شده" }, { status: 400 });
    if (code.minPurchase && basePrice < code.minPurchase) return NextResponse.json({ ok: false, error: `حداقل خرید ${code.minPurchase.toLocaleString("en-US")} تومان است` }, { status: 400 });
    const extra = code.kind === "percent" ? Math.round((basePrice * code.amount) / 100) : code.amount;
    const capped = code.maxDiscount ? Math.min(extra, code.maxDiscount) : extra;
    discount += capped;
  }

  const afterDiscount = Math.max(0, basePrice - discount);
  const tax = Math.round((afterDiscount * pkg.taxPercent) / 100);
  const amount = afterDiscount + tax;

  return NextResponse.json({
    ok: true,
    pkgName: pkg.name,
    pkgPrice: basePrice,
    discount,
    tax,
    amount,
  });
}
