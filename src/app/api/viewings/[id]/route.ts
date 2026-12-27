import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { properties, propertyViewings, users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { alertUser } from "@/lib/alerts";
import { formatTehran } from "@/lib/viewings";
import { LIVE_VIEWING_STATUSES, bookedInstants, isSlotTaken, ownerRules } from "@/lib/viewing-db";
import { parseAnyTime, validateRequestedTime } from "@/lib/viewing-slots";

export const dynamic = "force-dynamic";

type Action = "confirmed" | "cancelled" | "done" | "reschedule" | "accept_reschedule";
const ACTIONS = new Set<string>(["confirmed", "cancelled", "done", "reschedule", "accept_reschedule"]);

/**
 * PATCH { status: action, proposedAt? }
 * Owner (or admin): confirm a request, mark a confirmed visit done, cancel, or propose another time.
 * Visitor: cancel, or accept / decline the owner's proposed time (accept = cancel only when declined).
 */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "وارد شوید." }, { status: 401 });
  const id = Number((await params).id);
  const data = (await req.json().catch(() => null)) as { status?: string; proposedAt?: unknown } | null;
  if (!Number.isSafeInteger(id) || !data?.status || !ACTIONS.has(data.status)) return NextResponse.json({ ok: false, error: "درخواست نامعتبر است." }, { status: 400 });
  const action = data.status as Action;

  const [viewing] = await db.select().from(propertyViewings).where(eq(propertyViewings.id, id)).limit(1);
  if (!viewing) return NextResponse.json({ ok: false, error: "قرار بازدید پیدا نشد." }, { status: 404 });

  const isOwner = viewing.ownerId === user.id || user.role === "admin";
  const isVisitor = viewing.requesterId === user.id;
  const from = viewing.status;
  const live = (LIVE_VIEWING_STATUSES as readonly string[]).includes(from);

  // Who may do what, and from which state.
  const ownerOk = isOwner && (
    (action === "confirmed" && from === "requested") ||
    (action === "done" && from === "confirmed") ||
    (action === "cancelled" && live) ||
    (action === "reschedule" && (from === "requested" || from === "confirmed"))
  );
  const visitorOk = isVisitor && !isOwner && (
    (action === "cancelled" && live) ||
    (action === "accept_reschedule" && from === "reschedule_proposed")
  );
  if (!ownerOk && !visitorOk) {
    return NextResponse.json({ ok: false, error: isOwner || isVisitor ? "این تغییر وضعیت مجاز نیست." : "دسترسی مجاز نیست." }, { status: isOwner || isVisitor ? 409 : 403 });
  }

  const [prop] = await db.select({ title: properties.title, userId: properties.userId }).from(properties).where(eq(properties.id, viewing.propertyId)).limit(1);
  const now = new Date();

  // Compute the new state.
  let nextStatus: string = action === "reschedule" ? "reschedule_proposed" : action === "accept_reschedule" ? "confirmed" : action;
  let scheduledAt = viewing.scheduledAt;
  let proposedAt: Date | null = null;
  if (action === "reschedule") {
    const when = parseAnyTime(data.proposedAt);
    const rules = await ownerRules(viewing.ownerId);
    const err = validateRequestedTime(when, rules, now);
    if (err || !when) return NextResponse.json({ ok: false, error: err ?? "زمان پیشنهادی را انتخاب کنید." }, { status: 400 });
    if ((await bookedInstants(viewing.ownerId, now)).has(when.getTime())) return NextResponse.json({ ok: false, error: "این زمان قبلاً رزرو شده است." }, { status: 409 });
    proposedAt = when;
  }
  if (action === "accept_reschedule") {
    if (!viewing.proposedAt || viewing.proposedAt <= now) return NextResponse.json({ ok: false, error: "زمان پیشنهادی دیگر معتبر نیست." }, { status: 409 });
    scheduledAt = viewing.proposedAt;
  }

  try {
    await db.transaction(async (tx) => {
      // Re-check the state inside the transaction so two clicks cannot both apply.
      const [current] = await tx.select({ status: propertyViewings.status }).from(propertyViewings).where(eq(propertyViewings.id, id)).for("update");
      if (current?.status !== from) throw Object.assign(new Error("stale"), { stale: true });
      await tx.update(propertyViewings).set({
        status: nextStatus,
        scheduledAt,
        proposedAt,
        // A new time means the reminders must fire again for it.
        ...(action === "accept_reschedule" ? { reminderSent: false, reminderDaySent: false } : {}),
        updatedAt: now,
      }).where(eq(propertyViewings.id, id));
    });
  } catch (err) {
    if ((err as { stale?: boolean }).stale) return NextResponse.json({ ok: false, error: "وضعیت این قرار تغییر کرده است. صفحه را تازه کنید." }, { status: 409 });
    if (isSlotTaken(err)) return NextResponse.json({ ok: false, error: "این زمان قبلاً برای بازدید دیگری رزرو شده است." }, { status: 409 });
    throw err;
  }

  // Tell the other side.
  const otherId = isVisitor && !isOwner ? viewing.ownerId : viewing.requesterId;
  const [other] = await db.select({ phone: users.phone, name: users.name }).from(users).where(eq(users.id, otherId)).limit(1);
  const title = prop?.title ?? "";
  const when = formatTehran(scheduledAt);
  const proposedWhen = proposedAt ? formatTehran(proposedAt) : "";
  const note: Record<string, { body: string; sms?: { key: string; vars: Record<string, string> } }> = {
    confirmed: { body: `قرار بازدید «${title}» در ${when} تأیید شد.`, sms: { key: "viewing_confirmed", vars: { name: other?.name ?? "", propertyTitle: title, when } } },
    cancelled: { body: `قرار بازدید «${title}» در ${when} لغو شد.`, sms: { key: "viewing_cancelled", vars: { name: other?.name ?? "", propertyTitle: title, when } } },
    done: { body: `بازدید «${title}» انجام شد.` },
    reschedule_proposed: { body: `مالک «${title}» زمان ${proposedWhen} را پیشنهاد داد. تأیید یا رد کنید.`, sms: { key: "viewing_reschedule", vars: { name: other?.name ?? "", propertyTitle: title, when: proposedWhen } } },
    rescheduled: { body: `زمان بازدید «${title}» به ${when} منتقل و تأیید شد.`, sms: { key: "viewing_rescheduled", vars: { name: other?.name ?? "", propertyTitle: title, when } } },
  };
  let msgKey: string = nextStatus;
  if (action === "accept_reschedule") msgKey = "rescheduled";
  const msg = note[msgKey];
  if (msg && (nextStatus !== "done" || isOwner)) {
    await alertUser({
      userId: otherId,
      phone: other?.phone,
      kind: `viewing_${msgKey === "rescheduled" ? "rescheduled" : nextStatus}`,
      title: msgKey === "reschedule_proposed" ? "پیشنهاد زمان جدید بازدید" : "به‌روزرسانی قرار بازدید",
      body: msg.body,
      url: "/dashboard/viewings",
      sms: msg.sms,
    });
  }
  return NextResponse.json({ ok: true, status: nextStatus, scheduledAt });
}
