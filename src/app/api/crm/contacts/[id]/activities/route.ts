import { NextResponse } from "next/server";
import { db } from "@/db";
import { crmActivities } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { ACTIVITY_KIND_KEYS } from "@/lib/crm";
import { ownContact } from "@/lib/crm-access";
import { parseTehranDateTime } from "@/lib/viewings";

export const dynamic = "force-dynamic";

// POST { kind: note|task|reminder|meeting, body, dueAt? ("YYYY-MM-DDTHH:mm", Tehran) }
// Tasks, reminders and meetings with a due time send an SMS to the agent when due.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "وارد شوید." }, { status: 401 });
  const contactId = Number((await params).id);
  if (!(await ownContact(contactId, user.id))) return NextResponse.json({ ok: false, error: "مشتری پیدا نشد." }, { status: 404 });

  const data = (await req.json().catch(() => null)) as { kind?: string; body?: unknown; dueAt?: unknown } | null;
  if (!data?.kind || !ACTIVITY_KIND_KEYS.has(data.kind)) return NextResponse.json({ ok: false, error: "نوع یادداشت نامعتبر است." }, { status: 400 });
  const body = typeof data.body === "string" ? data.body.trim().slice(0, 2000) : "";
  if (!body) return NextResponse.json({ ok: false, error: "متن را وارد کنید." }, { status: 400 });

  let dueAt: Date | null = null;
  if (data.dueAt) {
    dueAt = parseTehranDateTime(data.dueAt);
    if (!dueAt) return NextResponse.json({ ok: false, error: "زمان معتبر نیست." }, { status: 400 });
    if (dueAt.getTime() < Date.now() + 5 * 60_000) return NextResponse.json({ ok: false, error: "زمان آلارم باید حداقل ۵ دقیقه بعد باشد." }, { status: 400 });
  }
  if (data.kind === "meeting" && !dueAt) return NextResponse.json({ ok: false, error: "زمان قرار ملاقات را انتخاب کنید." }, { status: 400 });

  const [row] = await db
    .insert(crmActivities)
    .values({ contactId, ownerId: user.id, kind: data.kind, body, dueAt })
    .returning({ id: crmActivities.id });
  return NextResponse.json({ ok: true, id: row.id });
}
