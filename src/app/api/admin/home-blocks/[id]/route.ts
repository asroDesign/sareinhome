import { NextResponse } from "next/server";
import { db } from "@/db";
import { homeBlocks } from "@/db/schema";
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
  if (typeof data?.kind === "string" && data.kind.trim()) patch.kind = data.kind.trim().slice(0, 32);
  if (typeof data?.title === "string") patch.title = data.title.trim().slice(0, 200) || null;
  if (typeof data?.subtitle === "string") patch.subtitle = data.subtitle.trim() || null;
  if (data?.props && typeof data.props === "object" && !Array.isArray(data.props)) patch.props = data.props;
  if (typeof data?.sortOrder === "number" && Number.isSafeInteger(data.sortOrder) && data.sortOrder >= 0) patch.sortOrder = data.sortOrder;
  if (typeof data?.isActive === "boolean") patch.isActive = data.isActive;
  if (!Object.keys(patch).length) return NextResponse.json({ ok: false }, { status: 400 });
  const [row] = await db.update(homeBlocks).set(patch as typeof homeBlocks.$inferInsert).where(eq(homeBlocks.id, Number(id))).returning();
  if (!row) return NextResponse.json({ ok: false }, { status: 404 });
  return NextResponse.json({ ok: true, block: row });
}
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false }, { status: 403 });
  const { id } = await params;
  await db.delete(homeBlocks).where(eq(homeBlocks.id, Number(id)));
  return NextResponse.json({ ok: true });
}
