import { isDemoMode } from "@/lib/demo";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { discountCodes, orders, packages } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { settleAgencySubscriptionOrder } from "@/lib/agency-subscription-payment";

export const dynamic = "force-dynamic";

/**
 * Mock Zarinpal integration
 * In production, POST to https://api.zarinpal.com/pg/v4/payment/request.json with process.env.ZARINPAL_MERCHANT_ID
 * Then redirect to https://www.zarinpal.com/pg/StartPay/{authority}
 * On callback verify via /pg/v4/payment/verify.json
 */

export async function POST(req: Request) {
  if (!isDemoMode()) return NextResponse.json({ ok: false, error: "درگاه پکیج‌ها نیازمند اتصال واقعی است؛ پرداخت آزمایشی غیرفعال است." }, { status: 503 });
  if (!isDemoMode() && (!process.env.ZARINPAL_MERCHANT_ID || process.env.ZARINPAL_SANDBOX === "true")) {
    return NextResponse.json({ ok: false, error: "درگاه پرداخت واقعی هنوز پیکربندی نشده است." }, { status: 503 });
  }

  const data = (await req.json().catch(() => null)) as {
    packageId?: number;
    userName?: string;
    userPhone?: string;
    discountCode?: string;
    callbackURL?: string;
  } | null;
  if (!data?.packageId) return NextResponse.json({ ok: false, error: "پکیج نامعتبر" }, { status: 400 });

  const [pkg] = await db.select().from(packages).where(eq(packages.id, data.packageId)).limit(1);
  if (!pkg) return NextResponse.json({ ok: false, error: "پکیج یافت نشد" }, { status: 404 });

  const basePrice = pkg.price;
  let discount = Math.round((basePrice * pkg.discountPercent) / 100);
  let codeId: number | null = null;

  if (data.discountCode) {
    const [code] = await db
      .select()
      .from(discountCodes)
      .where(eq(discountCodes.code, data.discountCode.toUpperCase()))
      .limit(1);
    if (!code || !code.isActive) {
      return NextResponse.json({ ok: false, error: "کد تخفیف نامعتبر" }, { status: 400 });
    }
    if (code.usageLimit && code.usedCount >= code.usageLimit) {
      return NextResponse.json({ ok: false, error: "ظرفیت کد تخفیف پر شده است" }, { status: 400 });
    }
    if (code.expiresAt && new Date(code.expiresAt).getTime() < Date.now()) {
      return NextResponse.json({ ok: false, error: "کد تخفیف منقضی شده است" }, { status: 400 });
    }
    if (code.minPurchase && basePrice < code.minPurchase) {
      return NextResponse.json({ ok: false, error: "حداقل خرید رعایت نشده" }, { status: 400 });
    }
    const extra = code.kind === "percent"
      ? Math.round((basePrice * code.amount) / 100)
      : code.amount;
    const capped = code.maxDiscount ? Math.min(extra, code.maxDiscount) : extra;
    discount += capped;
    codeId = code.id;
  }

  const afterDiscount = Math.max(0, basePrice - discount);
  const tax = Math.round((afterDiscount * pkg.taxPercent) / 100);
  const finalAmount = afterDiscount + tax;

  const merchant = process.env.ZARINPAL_MERCHANT_ID;
  const authority = `A${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

  const [order] = await db
    .insert(orders)
    .values({
      packageId: pkg.id,
      discountCodeId: codeId,
      amount: basePrice,
      discountAmount: discount,
      tax,
      finalAmount,
      gateway: "zarinpal",
      gatewayAuthority: authority,
      status: "pending",
    })
    .returning();

  // In sandbox, immediately mark as paid to simulate flow
  const isSandbox = !merchant;
  const paymentUrl = isSandbox
    ? `/payment/success?orderId=${order.id}&authority=${authority}`
    : `https://www.zarinpal.com/pg/StartPay/${authority}`;

  if (codeId) {
    await db.update(discountCodes).set({ usedCount: sql`${discountCodes.usedCount} + 1` }).where(eq(discountCodes.id, codeId));
  }

  return NextResponse.json({
    ok: true,
    orderId: order.id,
    authority,
    amount: finalAmount,
    discountApplied: discount,
    paymentUrl,
    mode: isSandbox ? "sandbox" : "live",
  });
}

// GET ?orderId=... — verify (mock)
export async function GET(req: Request) {
  if (!isDemoMode()) return NextResponse.json({ ok: false, error: "تأیید آزمایشی پرداخت غیرفعال است" }, { status: 404 });
  const url = new URL(req.url);
  const orderId = url.searchParams.get("orderId");
  const authority = url.searchParams.get("authority");
  if (!orderId) return NextResponse.json({ ok: false }, { status: 400 });
  const [order] = await db.select().from(orders).where(eq(orders.id, Number(orderId))).limit(1);
  if (!order) return NextResponse.json({ ok: false, error: "سفارش یافت نشد" }, { status: 404 });
  if (order.gateway === "cash") return NextResponse.json({ ok: false, error: "این صورتحساب نقدی است." }, { status: 409 });
  if (!order.gatewayAuthority || !authority || authority !== order.gatewayAuthority) return NextResponse.json({ ok: false, error: "شناسهٔ پرداخت معتبر نیست." }, { status: 403 });
  if (order.status !== "paid" && order.agencyId) {
    try {
      const settled = await settleAgencySubscriptionOrder(order.id, `DEMO-${Date.now()}`);
      if (!settled.ok) return NextResponse.json({ ok: false, error: "پرداخت ثبت نشد." }, { status: 409 });
    } catch {
      return NextResponse.json({ ok: false, error: "فعال‌سازی اشتراک انجام نشد." }, { status: 500 });
    }
  } else if (order.status !== "paid") {
    await db
      .update(orders)
      .set({ status: "paid", gatewayRefId: `REF${Date.now()}` })
      .where(eq(orders.id, order.id));
  }
  const [updated] = await db.select().from(orders).where(eq(orders.id, order.id)).limit(1);
  return NextResponse.json({ ok: true, order: updated });
}
