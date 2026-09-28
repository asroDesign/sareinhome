import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { hostPayoutRequests } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { postPayoutUnlock } from "@/lib/accounting";

export const dynamic = "force-dynamic";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const host = await getSessionUser();
  if (!host || !["host", "admin"].includes(host.role)) return NextResponse.json({ ok: false, error: "دسترسی غیرمجاز" }, { status: 403 });
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id <= 0) return NextResponse.json({ ok: false, error: "شناسه درخواست معتبر نیست." }, { status: 400 });

  const result = await db.transaction(async (tx) => {
    const [request] = await tx.select().from(hostPayoutRequests).where(eq(hostPayoutRequests.id, id)).for("update").limit(1);
    if (!request || request.hostId !== host.id) return { status: 404, error: "درخواست پیدا نشد." };
    if (request.status !== "pending") return { status: 409, error: "فقط درخواست در انتظار را می‌توان لغو کرد." };
    await tx.update(hostPayoutRequests).set({ status: "cancelled", reviewedAt: new Date() }).where(and(eq(hostPayoutRequests.id, id), eq(hostPayoutRequests.status, "pending")));
    await postPayoutUnlock(tx, id, host.id, request.amount, host.id);
    return { status: 200 };
  });
  if ("error" in result) return NextResponse.json({ ok: false, error: result.error }, { status: result.status });
  return NextResponse.json({ ok: true });
}
