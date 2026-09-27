import { NextResponse } from "next/server";
import { db } from "@/db";
import { pushSubscriptions } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

// POST — subscribe (client sends PushSubscription JSON)
export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "لطفاً وارد شوید" }, { status: 401 });

  const data = (await req.json().catch(() => null)) as {
    endpoint?: string; keys?: { p256dh?: string; auth?: string }; userAgent?: string;
  } | null;
  if (!data?.endpoint || !data.keys?.p256dh || !data.keys?.auth) {
    return NextResponse.json({ ok: false, error: "پارامتر ناقص" }, { status: 400 });
  }

  // Upsert
  const existing = await db.select().from(pushSubscriptions).where(eq(pushSubscriptions.endpoint, data.endpoint)).limit(1);
  if (existing[0]) {
    await db.update(pushSubscriptions).set({
      userId: user.id, p256dh: data.keys.p256dh, auth: data.keys.auth, userAgent: data.userAgent ?? null,
    }).where(eq(pushSubscriptions.endpoint, data.endpoint));
  } else {
    await db.insert(pushSubscriptions).values({
      userId: user.id, endpoint: data.endpoint,
      p256dh: data.keys.p256dh, auth: data.keys.auth, userAgent: data.userAgent ?? null,
    });
  }

  return NextResponse.json({ ok: true });
}

// DELETE ?endpoint=... — unsubscribe
export async function DELETE(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  const url = new URL(req.url);
  const endpoint = url.searchParams.get("endpoint");
  if (endpoint) {
    await db.delete(pushSubscriptions).where(eq(pushSubscriptions.endpoint, endpoint));
  }
  return NextResponse.json({ ok: true });
}
