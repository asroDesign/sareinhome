import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { mediaAssets } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new NextResponse(null, { status: 404 });
  const [asset] = await db.select({ mimeType: mediaAssets.mimeType, dataBase64: mediaAssets.dataBase64 }).from(mediaAssets).where(eq(mediaAssets.id, id)).limit(1);
  if (!asset) return new NextResponse(null, { status: 404 });
  const bytes = Buffer.from(asset.dataBase64, "base64");
  return new NextResponse(bytes, { headers: {
    "Content-Type": asset.mimeType,
    "Content-Length": String(bytes.byteLength),
    "Content-Disposition": "inline",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "public, max-age=31536000, immutable",
  } });
}
