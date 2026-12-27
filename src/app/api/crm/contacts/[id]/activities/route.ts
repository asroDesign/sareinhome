import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { crmActivities, crmContacts } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { ACTIVITY_KIND_KEYS, CONTACT_OUTCOME_KEYS, CONTACT_OUTCOME_LABEL } from "@/lib/crm-constants";
import { ownContact } from "@/lib/crm-access";
import { parseTehranDateTime } from "@/lib/viewings";

export const dynamic = "force-dynamic";

const CONTACT_KINDS = new Set(["call", "message"]);

/**
 * POST { kind, body?, dueAt?, outcome?, nextActionAt?, nextAction? }
 * - call / message: records the contact, sets the client's last-contact time, and may set the next follow-up.
 * - task / reminder / meeting: with dueAt, sends an SMS to the agent when due.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "وارد شوید." }, { status: 401 });
  const contactId = Number((await params).id);
  if (!(await ownContact(contactId, user.id))) return NextResponse.json({ ok: false, error: "مشتری پیدا نشد." }, { status: 404 });

  const data = (await req.json().catch(() => null)) as { kind?: string; body?: unknown; dueAt?: unknown; outcome?: unknown; nextActionAt?: unknown; nextAction?: unknown } | null;
  if (!data?.kind || !ACTIVITY_KIND_KEYS.has(data.kind)) return NextResponse.json({ ok: false, error: "نوع یادداشت نامعتبر است." }, { status: 400 });
  const isContact = CONTACT_KINDS.has(data.kind);
  const outcome = typeof data.outcome === "string" && CONTACT_OUTCOME_KEYS.has(data.outcome) ? data.outcome : null;
  if (isContact && typeof data.outcome === "string" && !outcome) return NextResponse.json({ ok: false, error: "نتیجهٔ تماس نامعتبر است." }, { status: 400 });

  let body = typeof data.body === "string" ? data.body.trim().slice(0, 2000) : "";
  if (isContact && !body) body = outcome ? CONTACT_OUTCOME_LABEL[outcome] : data.kind === "call" ? "تماس انجام شد" : "پیام ارسال شد";
  if (!body) return NextResponse.json({ ok: false, error: "متن را وارد کنید." }, { status: 400 });

  let dueAt: Date | null = null;
  if (!isContact && data.dueAt) {
    dueAt = parseTehranDateTime(data.dueAt);
    if (!dueAt) return NextResponse.json({ ok: false, error: "زمان معتبر نیست." }, { status: 400 });
    if (dueAt.getTime() < Date.now() + 5 * 60_000) return NextResponse.json({ ok: false, error: "زمان آلارم باید حداقل ۵ دقیقه بعد باشد." }, { status: 400 });
  }
  if (data.kind === "meeting" && !dueAt) return NextResponse.json({ ok: false, error: "زمان قرار ملاقات را انتخاب کنید." }, { status: 400 });

  let nextActionAt: Date | null = null;
  if (isContact && data.nextActionAt) {
    nextActionAt = parseTehranDateTime(data.nextActionAt);
    if (!nextActionAt) return NextResponse.json({ ok: false, error: "زمان پیگیری بعدی نامعتبر است." }, { status: 400 });
  }
  const nextAction = isContact && typeof data.nextAction === "string" && data.nextAction.trim() ? data.nextAction.trim().slice(0, 200) : null;

  const [row] = await db.transaction(async (tx) => {
    const inserted = await tx
      .insert(crmActivities)
      .values({ contactId, ownerId: user.id, kind: data.kind!, body, outcome, dueAt })
      .returning({ id: crmActivities.id });
    if (isContact) {
      const now = new Date();
      await tx.update(crmContacts).set({
        lastContactedAt: now,
        // A visit set on the phone moves the client forward; the agent can change the stage manually later.
        ...(outcome === "interested" ? { category: "interested" } : {}),
        ...(outcome === "visit_set" ? { category: "visited" } : {}),
        ...(outcome === "not_interested" ? { category: "lost" } : {}),
        ...(nextActionAt ? { nextActionAt, nextAction: nextAction ?? "تماس" } : {}),
        updatedAt: now,
      }).where(eq(crmContacts.id, contactId));
    }
    return inserted;
  });
  return NextResponse.json({ ok: true, id: row.id });
}
