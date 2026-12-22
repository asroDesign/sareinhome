import { NextResponse } from "next/server";
import { db } from "@/db";
import { smsTemplates } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false }, { status: 403 });
  const { id } = await params;
  if (!Number.isSafeInteger(Number(id))) return NextResponse.json({ ok: false }, { status: 400 });
  const data = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const patch: Record<string, unknown> = { updatedAt: new Date() };
  if (typeof data?.key === "string" && data.key.trim()) patch.key = data.key.trim().slice(0, 60);
  if (typeof data?.label === "string" && data.label.trim()) patch.label = data.label.trim().slice(0, 120);
  if (data?.provider === "sms.ir" || data?.provider === "kavenegar") patch.provider = data.provider;
  if (data?.method === "pattern" || data?.method === "verify" || data?.method === "send") patch.method = data.method;
  if (typeof data?.patternCode === "string") patch.patternCode = data.patternCode.trim().slice(0, 80) || null;
  if (typeof data?.body === "string") patch.body = data.body || null;
  if (Array.isArray(data?.variables) && data.variables.every((v) => typeof v === "string")) patch.variables = data.variables.slice(0, 20);
  if (typeof data?.isActive === "boolean") patch.isActive = data.isActive;
  if (typeof data?.description === "string") patch.description = data.description.trim() || null;
  const [row] = await db.update(smsTemplates).set(patch as typeof smsTemplates.$inferInsert).where(eq(smsTemplates.id, Number(id))).returning();
  if (!row) return NextResponse.json({ ok: false }, { status: 404 });
  return NextResponse.json({ ok: true, template: row });
}
