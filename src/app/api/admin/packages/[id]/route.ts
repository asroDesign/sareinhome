import { NextResponse } from "next/server";
import { db } from "@/db";
import { packages } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const patch = await req.json();
  const [row] = await db.update(packages).set(patch).where(eq(packages.id, Number(id))).returning();
  return NextResponse.json({ ok: true, package: row });
}
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await db.delete(packages).where(eq(packages.id, Number(id)));
  return NextResponse.json({ ok: true });
}
