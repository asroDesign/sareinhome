import { NextResponse } from "next/server";
import { db } from "@/db";
import { agencies, properties } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست." }, { status: 403 });
  const { id } = await params;
  if (!Number.isSafeInteger(Number(id)) || Number(id) < 1) return NextResponse.json({ ok: false }, { status: 400 });
  const [row] = await db.execute<{ c: number }>(sql`select count(*)::int as c from properties where agency_id = ${Number(id)}`).then((r) => r.rows);
  if ((row?.c ?? 0) > 0) return NextResponse.json({ ok: false, error: `این آژانس ${row?.c} آگهی دارد` }, { status: 409 });
  void properties;
  await db.delete(agencies).where(eq(agencies.id, Number(id)));
  return NextResponse.json({ ok: true });
}
