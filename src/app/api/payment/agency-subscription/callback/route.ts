import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { settleAgencySubscriptionOrder } from "@/lib/agency-subscription-payment";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const orderId = Number(url.searchParams.get("orderId"));
  const authority = url.searchParams.get("Authority") ?? "";
  const status = url.searchParams.get("Status");
  const base = process.env.APP_URL || url.origin;
  const resultUrl = (result: "success" | "failed") => NextResponse.redirect(new URL(`/payment/success?orderId=${orderId}&status=${result}`, base));
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  if (!order?.agencyId || order.gateway !== "zarinpal" || !authority || order.gatewayAuthority !== authority) return resultUrl("failed");
  if (order.status === "paid") return resultUrl("success");
  if (order.status !== "pending" || status !== "OK" || !process.env.ZARINPAL_MERCHANT_ID) {
    await db.update(orders).set({ status: "failed" }).where(and(eq(orders.id, order.id), eq(orders.status, "pending")));
    return resultUrl("failed");
  }

  const sandbox = process.env.ZARINPAL_SANDBOX === "true";
  const apiBase = sandbox ? "https://sandbox.zarinpal.com/pg/v4/payment" : "https://api.zarinpal.com/pg/v4/payment";
  try {
    const response = await fetch(`${apiBase}/verify.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({ merchant_id: process.env.ZARINPAL_MERCHANT_ID, amount: order.finalAmount * 10, authority }),
    });
    const verified = await response.json().catch(() => null) as { data?: { code?: number; ref_id?: number | string } } | null;
    if (response.ok && (verified?.data?.code === 100 || verified?.data?.code === 101)) {
      const settled = await settleAgencySubscriptionOrder(order.id, String(verified.data.ref_id ?? ""));
      if (settled.ok) return resultUrl("success");
    }
  } catch {
    // Keep failed or unreachable callbacks pending for a safe retry.
  }
  await db.update(orders).set({ status: "failed" }).where(and(eq(orders.id, order.id), eq(orders.status, "pending")));
  return resultUrl("failed");
}
