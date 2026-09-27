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
  const patch = await req.json();
  const [row] = await db.update(homeBlocks).set(patch).where(eq(homeBlocks.id, Number(id))).returning();
  return NextResponse.json({ ok: true, block: row });
}
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false }, { status: 403 });
  const { id } = await params;
  await db.delete(homeBlocks).where(eq(homeBlocks.id, Number(id)));
  return NextResponse.json({ ok: true });
}
