import { NextResponse } from "next/server";
import { db } from "@/db";
import { caseFileItems, caseFiles } from "@/db/schema";
import { and, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

// Public — client leaves reaction/note on a case-file item
// POST { itemId, reaction, note }
export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const data = (await req.json().catch(() => null)) as { itemId?: number; reaction?: string; note?: string } | null;
  if (!data?.itemId) return NextResponse.json({ ok: false }, { status: 400 });

  const [cf] = await db.select().from(caseFiles).where(eq(caseFiles.shareToken, token)).limit(1);
  if (!cf) return NextResponse.json({ ok: false, error: "لینک نامعتبر" }, { status: 404 });

  await db.update(caseFileItems).set({
    clientReaction: data.reaction ?? null,
    clientNote: data.note ?? null,
  }).where(and(eq(caseFileItems.id, data.itemId), eq(caseFileItems.caseFileId, cf.id)));

  return NextResponse.json({ ok: true });
}
