import { db } from "@/db";
import { settings } from "@/db/schema";
import { eq } from "drizzle-orm";
export async function GET(req: Request) {
 const [row] = await db.select().from(settings).where(eq(settings.key, "site_logo_asset")).limit(1);
 const asset = row?.value as { mime?: string; data?: string; hash?: string } | undefined;
 if (!asset?.data || !asset.mime || !asset.hash) return new Response(null, { status: 404 });
 const headers = { "Content-Type": asset.mime, "Cache-Control": "public, max-age=3600, must-revalidate", "X-Content-Type-Options": "nosniff", ETag: `"${asset.hash}"` };
 if (req.headers.get("if-none-match") === headers.ETag) return new Response(null, { status: 304, headers });
 return new Response(new Uint8Array(Buffer.from(asset.data, "base64")), { headers });
}
