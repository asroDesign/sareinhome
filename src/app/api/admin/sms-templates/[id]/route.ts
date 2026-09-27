import { NextResponse } from "next/server";
import { db } from "@/db";
import { smsTemplates } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false }, { status: 403 });
  const { id } = await params;
  const patch = await req.json();
  patch.updatedAt = new Date();
  const [row] = await db.update(smsTemplates).set(patch).where(eq(smsTemplates.id, Number(id))).returning();
  return NextResponse.json({ ok: true, template: row });
}
