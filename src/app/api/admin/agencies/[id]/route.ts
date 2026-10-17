import { NextResponse } from "next/server";
import { db } from "@/db";
import { agencies, properties } from "@/db/schema";
import { eq, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [row] = await db.execute<{ c: number }>(sql`select count(*)::int as c from properties where agency_id = ${Number(id)}`).then((r) => r.rows);
  if ((row?.c ?? 0) > 0) return NextResponse.json({ ok: false, error: `این آژانس ${row?.c} آگهی دارد` }, { status: 409 });
  void properties;
  await db.delete(agencies).where(eq(agencies.id, Number(id)));
  return NextResponse.json({ ok: true });
}
