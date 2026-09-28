import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { hostDocuments } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user || !["host", "admin"].includes(user.role)) return NextResponse.json({ ok: false }, { status: 403 });
  const id = Number((await params).id);
  const [doc] = await db.select().from(hostDocuments).where(eq(hostDocuments.id, id)).limit(1);
  if (!doc || (doc.hostId !== user.id && user.role !== "admin") || !doc.fileData || !doc.mimeType) return NextResponse.json({ ok: false }, { status: 404 });
  const bytes = Buffer.from(doc.fileData, "base64");
  return new NextResponse(bytes, { headers: { "Content-Type": doc.mimeType, "Content-Length": String(bytes.length), "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(doc.fileName ?? doc.title)}`, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
}
