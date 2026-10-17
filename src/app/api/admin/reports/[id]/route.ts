import { NextResponse } from "next/server";
import { db } from "@/db";
import { reports } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const patch = await req.json();
  const [row] = await db.update(reports).set(patch).where(eq(reports.id, Number(id))).returning();
  return NextResponse.json({ ok: true, report: row });
}
