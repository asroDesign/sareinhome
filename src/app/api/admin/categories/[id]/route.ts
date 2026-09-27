import { NextResponse } from "next/server";
import { db } from "@/db";
import { categories, properties } from "@/db/schema";
import { eq, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const patch = await req.json();
  const [row] = await db.update(categories).set(patch).where(eq(categories.id, Number(id))).returning();
  return NextResponse.json({ ok: true, category: row });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [row] = await db.execute<{ c: number }>(sql`select count(*)::int as c from properties where category_id = ${Number(id)}`).then((r) => r.rows);
  if ((row?.c ?? 0) > 0) return NextResponse.json({ ok: false, error: `${row?.c ?? 0} آگهی به این دسته وابسته است` }, { status: 409 });
  void properties;
  await db.delete(categories).where(eq(categories.id, Number(id)));
  return NextResponse.json({ ok: true });
}
