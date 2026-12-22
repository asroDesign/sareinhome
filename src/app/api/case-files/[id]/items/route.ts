import { NextResponse } from "next/server";
import { db } from "@/db";
import { agencies, caseFileItems, caseFiles } from "@/db/schema";
import { and, eq, sql } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

async function authorize(caseFileId: number, userId: number, role: string) {
  const [cf] = await db.select().from(caseFiles).where(eq(caseFiles.id, caseFileId)).limit(1);
  if (!cf) return { ok: false as const, status: 404, error: "فایل یافت نشد" };
  if (role === "admin") return { ok: true as const, cf };
  const [agency] = await db.select().from(agencies).where(eq(agencies.id, cf.agencyId)).limit(1);
  if (!agency || agency.ownerId !== userId) return { ok: false as const, status: 403, error: "دسترسی مجاز نیست" };
  return { ok: true as const, cf };
}

// POST { propertyId, agentNote? }
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  const { id } = await params;
  const auth = await authorize(Number(id), user.id, user.role);
  if (!auth.ok) return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status });

  const data = (await req.json().catch(() => null)) as { propertyId?: number; agentNote?: string; sortOrder?: number } | null;
  if (!data?.propertyId) return NextResponse.json({ ok: false }, { status: 400 });

  try {
    const [row] = await db.insert(caseFileItems).values({
      caseFileId: Number(id),
      propertyId: data.propertyId,
      agentNote: data.agentNote ?? null,
      sortOrder: data.sortOrder ?? 0,
    }).returning();
    await db.update(caseFiles).set({ updatedAt: new Date() }).where(eq(caseFiles.id, Number(id)));
    return NextResponse.json({ ok: true, item: row });
  } catch {
    return NextResponse.json({ ok: false, error: "این ملک قبلاً در فایل موجود است" }, { status: 409 });
  }
}

// PATCH ?itemId=n { agentNote?, sortOrder? }
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  const { id } = await params;
  const auth = await authorize(Number(id), user.id, user.role);
  if (!auth.ok) return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status });

  const url = new URL(req.url);
  const itemId = Number(url.searchParams.get("itemId") ?? 0);
  if (!itemId) return NextResponse.json({ ok: false }, { status: 400 });
  const data = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const patch: Record<string, unknown> = {};
  if (typeof data?.agentNote === "string") patch.agentNote = data.agentNote.trim().slice(0, 2000) || null;
  if (typeof data?.sortOrder === "number" && Number.isSafeInteger(data.sortOrder) && data.sortOrder >= 0) patch.sortOrder = data.sortOrder;
  if (!Object.keys(patch).length) return NextResponse.json({ ok: false }, { status: 400 });
  const [row] = await db.update(caseFileItems).set(patch as typeof caseFileItems.$inferInsert).where(and(eq(caseFileItems.id, itemId), eq(caseFileItems.caseFileId, Number(id)))).returning();
  if (!row) return NextResponse.json({ ok: false }, { status: 404 });
  return NextResponse.json({ ok: true, item: row });
}

// DELETE ?itemId=n
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  const { id } = await params;
  const auth = await authorize(Number(id), user.id, user.role);
  if (!auth.ok) return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status });

  const url = new URL(req.url);
  const itemId = Number(url.searchParams.get("itemId") ?? 0);
  if (!itemId) return NextResponse.json({ ok: false }, { status: 400 });
  await db.delete(caseFileItems).where(and(eq(caseFileItems.id, itemId), eq(caseFileItems.caseFileId, Number(id))));
  void sql;
  return NextResponse.json({ ok: true });
}
