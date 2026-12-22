import { NextResponse } from "next/server";
import { db } from "@/db";
import { faqs } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false }, { status: 403 });
  const { id } = await params;
  if (!Number.isSafeInteger(Number(id))) return NextResponse.json({ ok: false }, { status: 400 });
  const data = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const patch: Record<string, unknown> = {};
  if (typeof data?.question === "string" && data.question.trim()) patch.question = data.question.trim().slice(0, 300);
  if (typeof data?.answer === "string" && data.answer.trim()) patch.answer = data.answer.trim();
  if (typeof data?.sortOrder === "number" && Number.isSafeInteger(data.sortOrder) && data.sortOrder >= 0) patch.sortOrder = data.sortOrder;
  if (!Object.keys(patch).length) return NextResponse.json({ ok: false }, { status: 400 });
  const [row] = await db.update(faqs).set(patch as typeof faqs.$inferInsert).where(eq(faqs.id, Number(id))).returning();
  if (!row) return NextResponse.json({ ok: false }, { status: 404 });
  return NextResponse.json({ ok: true, faq: row });
}
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false }, { status: 403 });
  const { id } = await params;
  await db.delete(faqs).where(eq(faqs.id, Number(id)));
  return NextResponse.json({ ok: true });
}
