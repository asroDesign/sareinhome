import { NextResponse } from "next/server";
import { db } from "@/db";
import { and, eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { agencies, orders, packages, users } from "@/db/schema";
import { sendTemplateSms } from "@/lib/sms";
import { SITE_URL } from "@/lib/constants";
import { isDemoMode } from "@/lib/demo";
import { randomUUID } from "node:crypto";

export const dynamic = "force-dynamic";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست." }, { status: 403 });
  const agencyId = Number((await params).id);
  if (!Number.isSafeInteger(agencyId) || agencyId < 1) return NextResponse.json({ ok: false, error: "شناسه آژانس معتبر نیست." }, { status: 400 });
  const data = await req.json().catch(() => null) as { packageId?: number; paymentMethod?: "cash" | "online" } | null;
  const packageId = Number(data?.packageId);
  const paymentMethod = data?.paymentMethod;
  if (!Number.isSafeInteger(packageId) || packageId < 1 || (paymentMethod !== "cash" && paymentMethod !== "online")) {
    return NextResponse.json({ ok: false, error: "پکیج یا روش پرداخت را انتخاب کنید." }, { status: 400 });
  }
  if (paymentMethod === "online" && !isDemoMode() && !process.env.ZARINPAL_MERCHANT_ID) {
    return NextResponse.json({ ok: false, error: "درگاه زرین‌پال پیکربندی نشده است." }, { status: 503 });
  }

  const [agency] = await db.select({ id: agencies.id, name: agencies.name, ownerId: agencies.ownerId }).from(agencies).where(eq(agencies.id, agencyId)).limit(1);
  if (!agency) return NextResponse.json({ ok: false, error: "آژانس پیدا نشد." }, { status: 404 });
  const [pkg] = await db.select().from(packages).where(and(eq(packages.id, packageId), eq(packages.isActive, true))).limit(1);
  if (!pkg) return NextResponse.json({ ok: false, error: "پکیج فعال انتخاب‌شده پیدا نشد." }, { status: 404 });
  const [owner] = agency.ownerId
    ? await db.select({ id: users.id, name: users.name, phone: users.phone }).from(users).where(eq(users.id, agency.ownerId)).limit(1)
    : [];
  if (paymentMethod === "cash" && !owner) return NextResponse.json({ ok: false, error: "برای ارسال صورتحساب نقدی ابتدا حساب مدیر آژانس را متصل کنید." }, { status: 400 });

  const discount = Math.round(pkg.price * pkg.discountPercent / 100);
  const net = Math.max(0, pkg.price - discount);
  const tax = Math.round(net * pkg.taxPercent / 100);
  const finalAmount = net + tax;
  const [order] = await db.insert(orders).values({
    userId: owner?.id ?? null,
    agencyId: agency.id,
    packageId: pkg.id,
    amount: pkg.price,
    discountAmount: discount,
    tax,
    finalAmount,
    gateway: paymentMethod === "cash" ? "cash" : "zarinpal",
    status: "pending",
  }).returning({ id: orders.id });

  if (paymentMethod === "cash") {
    const invoiceUrl = new URL(`/agency/invoices/${order.id}`, SITE_URL).toString();
    let smsSent = false;
    try {
      const sms = await sendTemplateSms("agency_invoice", owner!.phone, {
        managerName: owner!.name,
        agencyName: agency.name,
        packageName: pkg.name,
        amount: finalAmount.toLocaleString("en-US"),
        invoiceUrl,
      });
      smsSent = sms.ok;
    } catch { /* Keep the invoice accessible from the admin response if the SMS provider is unavailable. */ }
    return NextResponse.json({ ok: true, orderId: order.id, invoiceUrl, smsSent, message: smsSent ? "صورتحساب به شماره مدیر آژانس ارسال شد." : "صورتحساب ثبت شد اما پیامک ارسال نشد؛ تنظیمات پنل پیامکی را بررسی کنید." }, { status: 201 });
  }

  if (isDemoMode()) {
    const authority = `AG${randomUUID().replaceAll("-", "").slice(0, 30)}`;
    await db.update(orders).set({ gatewayAuthority: authority }).where(eq(orders.id, order.id));
    return NextResponse.json({ ok: true, orderId: order.id, mode: "demo", paymentUrl: `/payment/success?orderId=${order.id}&authority=${authority}` }, { status: 201 });
  }

  const merchantId = process.env.ZARINPAL_MERCHANT_ID!;
  const callback = new URL("/api/payment/agency-subscription/callback", process.env.APP_URL || SITE_URL);
  callback.searchParams.set("orderId", String(order.id));
  const sandbox = process.env.ZARINPAL_SANDBOX === "true";
  const apiBase = sandbox ? "https://sandbox.zarinpal.com/pg/v4/payment" : "https://api.zarinpal.com/pg/v4/payment";
  try {
    const response = await fetch(`${apiBase}/request.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({ merchant_id: merchantId, amount: finalAmount * 10, callback_url: callback.toString(), description: `اشتراک آژانس ${agency.name} - ${pkg.name}`, metadata: owner ? { mobile: owner.phone } : {} }),
    });
    const result = await response.json().catch(() => null) as { data?: { code?: number; authority?: string } } | null;
    const authority = result?.data?.authority;
    if (!response.ok || result?.data?.code !== 100 || !authority) {
      await db.update(orders).set({ status: "failed" }).where(eq(orders.id, order.id));
      return NextResponse.json({ ok: false, error: "اتصال به درگاه زرین‌پال برقرار نشد." }, { status: 502 });
    }
    await db.update(orders).set({ gatewayAuthority: authority }).where(eq(orders.id, order.id));
    const host = sandbox ? "https://sandbox.zarinpal.com" : "https://www.zarinpal.com";
    return NextResponse.json({ ok: true, orderId: order.id, mode: "online", paymentUrl: `${host}/pg/StartPay/${authority}` }, { status: 201 });
  } catch {
    await db.update(orders).set({ status: "failed" }).where(eq(orders.id, order.id));
    return NextResponse.json({ ok: false, error: "درخواست پرداخت ناموفق بود؛ دوباره تلاش کنید." }, { status: 502 });
  }
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false }, { status: 403 });

  const { id } = await params;
  const data = (await req.json().catch(() => null)) as {
    subscriptionActive?: boolean;
    subscriptionExpiresAt?: string | null;
    subscriptionPackageId?: number | null;
  } | null;
  if (!data) return NextResponse.json({ ok: false }, { status: 400 });

  if (data.subscriptionActive !== false) return NextResponse.json({ ok: false, error: "فعال‌سازی اشتراک فقط پس از تسویه صورتحساب انجام می‌شود." }, { status: 400 });

  const [row] = await db.update(agencies).set({ subscriptionActive: false }).where(eq(agencies.id, Number(id))).returning();
  return NextResponse.json({ ok: true, agency: row });
}
