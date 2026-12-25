import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { crmActivities } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { ownActivity } from "@/lib/crm-access";

export const dynamic = "force-dynamic";

// PATCH { done: boolean }
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "وارد شوید." }, { status: 401 });
  const id = Number((await params).id);
  if (!(await ownActivity(id, user.id))) return NextResponse.json({ ok: false, error: "یادداشت پیدا نشد." }, { status: 404 });
  const data = (await req.json().catch(() => null)) as { done?: unknown } | null;
  if (typeof data?.done !== "boolean") return NextResponse.json({ ok: false, error: "درخواست نامعتبر است." }, { status: 400 });
  await db.update(crmActivities).set({ done: data.done }).where(eq(crmActivities.id, id));
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "وارد شوید." }, { status: 401 });
  const id = Number((await params).id);
  if (!(await ownActivity(id, user.id))) return NextResponse.json({ ok: false, error: "یادداشت پیدا نشد." }, { status: 404 });
  await db.delete(crmActivities).where(eq(crmActivities.id, id));
  return NextResponse.json({ ok: true });
}
