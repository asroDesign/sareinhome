import { NextResponse } from "next/server";
import { db } from "@/db";
import { featureDefinitions } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const patch = await req.json();
  const [row] = await db.update(featureDefinitions).set(patch).where(eq(featureDefinitions.id, Number(id))).returning();
  return NextResponse.json({ ok: true, feature: row });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await db.delete(featureDefinitions).where(eq(featureDefinitions.id, Number(id)));
  return NextResponse.json({ ok: true });
}
