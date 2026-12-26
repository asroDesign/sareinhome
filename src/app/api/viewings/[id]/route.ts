import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { properties, propertyViewings, users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { alertUser } from "@/lib/alerts";
import { formatTehran } from "@/lib/viewings";

export const dynamic = "force-dynamic";

const STATUSES = new Set(["confirmed", "cancelled", "done"]);

// PATCH { status: "confirmed" | "cancelled" | "done" }
// Owner (or admin): confirm a request, mark a confirmed visit done, or cancel.
// Visitor: may only cancel.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "وارد شوید." }, { status: 401 });
  const id = Number((await params).id);
  const data = (await req.json().catch(() => null)) as { status?: string } | null;
  if (!Number.isSafeInteger(id) || !data?.status || !STATUSES.has(data.status)) return NextResponse.json({ ok: false, error: "درخواست نامعتبر است." }, { status: 400 });

  const [viewing] = await db.select().from(propertyViewings).where(eq(propertyViewings.id, id)).limit(1);
  if (!viewing) return NextResponse.json({ ok: false, error: "قرار بازدید پیدا نشد." }, { status: 404 });

  const isOwner = viewing.ownerId === user.id || user.role === "admin";
  const isVisitor = viewing.requesterId === user.id;
  if (!isOwner && !(isVisitor && data.status === "cancelled")) return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست." }, { status: 403 });

  const from = viewing.status;
  const allowed =
    (data.status === "confirmed" && from === "requested") ||
    (data.status === "done" && from === "confirmed") ||
    (data.status === "cancelled" && (from === "requested" || from === "confirmed"));
  if (!allowed) return NextResponse.json({ ok: false, error: "این تغییر وضعیت مجاز نیست." }, { status: 409 });

  await db.update(propertyViewings).set({ status: data.status, updatedAt: new Date() }).where(eq(propertyViewings.id, id));

  // Tell the other side. The owner is informed of cancellations by the visitor, and the visitor of confirmations and owner cancellations.
  const [prop] = await db.select({ title: properties.title }).from(properties).where(eq(properties.id, viewing.propertyId)).limit(1);
  const otherId = isVisitor ? viewing.ownerId : viewing.requesterId;
  const [other] = await db.select({ phone: users.phone, name: users.name }).from(users).where(eq(users.id, otherId)).limit(1);
  const when = formatTehran(viewing.scheduledAt);
  const texts: Record<string, string> = {
    confirmed: `قرار بازدید «${prop?.title ?? ""}» در ${when} تأیید شد.`,
    cancelled: `قرار بازدید «${prop?.title ?? ""}» در ${when} لغو شد.`,
    done: `بازدید «${prop?.title ?? ""}» انجام شد.`,
  };
  if (data.status !== "done" || isOwner) {
    await alertUser({
      userId: otherId, phone: other?.phone, kind: `viewing_${data.status}`, title: "به‌روزرسانی قرار بازدید", body: texts[data.status], url: "/dashboard/viewings",
      sms: data.status !== "done" ? { key: `viewing_${data.status}`, vars: { name: other?.name ?? "", propertyTitle: prop?.title ?? "", when } } : undefined,
    });
  }
  return NextResponse.json({ ok: true, status: data.status });
}
