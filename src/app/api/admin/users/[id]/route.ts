import { NextResponse } from "next/server";
import { db } from "@/db";
import { properties, users } from "@/db/schema";
import { eq, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const patch = await req.json();
  const [row] = await db.update(users).set(patch).where(eq(users.id, Number(id))).returning();
  return NextResponse.json({ ok: true, user: row });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [row] = await db.execute<{ c: number }>(sql`select count(*)::int as c from properties where user_id = ${Number(id)}`).then((r) => r.rows);
  if ((row?.c ?? 0) > 0) return NextResponse.json({ ok: false, error: `این کاربر ${row?.c} آگهی دارد` }, { status: 409 });
  void properties;
  await db.delete(users).where(eq(users.id, Number(id)));
  return NextResponse.json({ ok: true });
}
