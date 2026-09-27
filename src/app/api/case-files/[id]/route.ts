import { NextResponse } from "next/server";
import { db } from "@/db";
import { agencies, caseFileItems, caseFiles } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

async function authorize(id: number, userId: number, role: string) {
  const [cf] = await db.select().from(caseFiles).where(eq(caseFiles.id, id)).limit(1);
  if (!cf) return { ok: false as const, status: 404, error: "فایل یافت نشد" };
  if (role === "admin") return { ok: true as const, cf };
  const [agency] = await db.select().from(agencies).where(eq(agencies.id, cf.agencyId)).limit(1);
  if (!agency || agency.ownerId !== userId) return { ok: false as const, status: 403, error: "دسترسی مجاز نیست" };
  return { ok: true as const, cf };
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  const { id } = await params;
  const auth = await authorize(Number(id), user.id, user.role);
  if (!auth.ok) return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status });

  const patch = await req.json();
  const [row] = await db.update(caseFiles).set({ ...patch, updatedAt: new Date() }).where(eq(caseFiles.id, Number(id))).returning();
  return NextResponse.json({ ok: true, caseFile: row });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  const { id } = await params;
  const auth = await authorize(Number(id), user.id, user.role);
  if (!auth.ok) return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status });

  void caseFileItems;
  await db.delete(caseFiles).where(eq(caseFiles.id, Number(id)));
  return NextResponse.json({ ok: true });
}
