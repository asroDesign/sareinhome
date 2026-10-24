import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { agencies, orders, packages } from "@/db/schema";

/** Mark an agency package order paid exactly once and extend the agency subscription. */
export async function settleAgencySubscriptionOrder(orderId: number, referenceId: string) {
  return db.transaction(async (tx) => {
    const [paidOrder] = await tx.update(orders)
      .set({ status: "paid", gatewayRefId: referenceId || null })
      .where(and(eq(orders.id, orderId), eq(orders.status, "pending")))
      .returning();

    if (!paidOrder) {
      const [existing] = await tx.select({ status: orders.status }).from(orders).where(eq(orders.id, orderId)).limit(1);
      return { ok: existing?.status === "paid", alreadyPaid: existing?.status === "paid" };
    }
    if (!paidOrder.agencyId || !paidOrder.packageId) throw new Error("Agency package order is missing its agency or package.");

    const [agency] = await tx.select().from(agencies).where(eq(agencies.id, paidOrder.agencyId)).limit(1);
    const [pkg] = await tx.select().from(packages).where(eq(packages.id, paidOrder.packageId)).limit(1);
    if (!agency || !pkg) throw new Error("Agency or package no longer exists.");

    const now = new Date();
    const currentExpiry = agency.subscriptionActive && agency.subscriptionExpiresAt && agency.subscriptionExpiresAt > now
      ? agency.subscriptionExpiresAt
      : now;
    const expiresAt = new Date(currentExpiry.getTime() + pkg.durationDays * 86400000);
    await tx.update(agencies).set({
      subscriptionActive: true,
      subscriptionPackageId: pkg.id,
      subscriptionExpiresAt: expiresAt,
    }).where(eq(agencies.id, agency.id));

    return { ok: true, agencyId: agency.id, expiresAt, alreadyPaid: false };
  });
}
