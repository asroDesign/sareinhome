import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { settleAgencySubscriptionOrder } from "@/lib/agency-subscription-payment";

export const dynamic = "force-dynamic";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست." }, { status: 403 });
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id < 1) return NextResponse.json({ ok: false, error: "شناسه صورتحساب نامعتبر است." }, { status: 400 });
  const [order] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  if (!order || order.gateway !== "cash" || !order.agencyId || !order.packageId) return NextResponse.json({ ok: false, error: "صورتحساب نقدی آژانس پیدا نشد." }, { status: 404 });
  if (order.status !== "pending") return NextResponse.json({ ok: false, error: "این صورتحساب دیگر در انتظار دریافت وجه نیست." }, { status: 409 });
  try {
    const result = await settleAgencySubscriptionOrder(order.id, `CASH-${order.id}`);
    if (!result.ok) return NextResponse.json({ ok: false, error: "تأیید دریافت وجه انجام نشد." }, { status: 409 });
    return NextResponse.json({ ok: true, agencyId: result.agencyId, expiresAt: result.expiresAt });
  } catch {
    return NextResponse.json({ ok: false, error: "ثبت دریافت نقدی انجام نشد." }, { status: 500 });
  }
}
