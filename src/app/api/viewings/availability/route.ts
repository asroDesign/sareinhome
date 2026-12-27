import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { viewingAvailability } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { ownerRules } from "@/lib/viewing-db";
import { cleanRules } from "@/lib/viewing-slots";

export const dynamic = "force-dynamic";

// GET → this user's weekly visiting hours.
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "وارد شوید." }, { status: 401 });
  return NextResponse.json({ ok: true, rules: await ownerRules(user.id) });
}

// PUT { rules: [{ weekday, startMinute, endMinute, slotMinutes }] } replaces all of this user's hours.
export async function PUT(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "وارد شوید." }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { rules?: unknown } | null;
  const cleaned = cleanRules(body?.rules ?? []);
  if (!cleaned.ok) return NextResponse.json({ ok: false, error: cleaned.error }, { status: 400 });

  await db.transaction(async (tx) => {
    await tx.delete(viewingAvailability).where(eq(viewingAvailability.ownerId, user.id));
    if (cleaned.rules.length) {
      await tx.insert(viewingAvailability).values(cleaned.rules.map((r) => ({ ownerId: user.id, ...r })));
    }
  });
  return NextResponse.json({ ok: true, count: cleaned.rules.length });
}
