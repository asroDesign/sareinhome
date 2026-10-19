import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { invalidateSettingsCache } from "@/lib/settings";
export async function POST(req: Request) {
  const user = await getSessionUser();
  if (user?.role !== "admin") return NextResponse.json({ error: "دسترسی مجاز نیست" }, { status: 403 });
  if (Number(req.headers.get("content-length")) > 600_000) return NextResponse.json({ error: "حداکثر حجم ۵۱۲ کیلوبایت است" }, { status: 413 });
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File) || file.size > 512_000 || file.size < 12) return NextResponse.json({ error: "فایل تصویر معتبر با حداکثر حجم ۵۱۲ کیلوبایت انتخاب کنید" }, { status: 400 });
  const bytes = Buffer.from(await file.arrayBuffer());
  const mime = bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) ? "image/png" : bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255 ? "image/jpeg" : bytes.toString("ascii",0,4) === "RIFF" && bytes.toString("ascii",8,12) === "WEBP" ? "image/webp" : null;
  if (!mime) return NextResponse.json({ error: "فرمت‌های مجاز: PNG، JPEG و WebP" }, { status: 400 });
  const hash = createHash("sha256").update(bytes).digest("hex").slice(0,20);
  const url = `/api/site-logo?v=${hash}`;
  await db.transaction(async tx => {
    for (const [key,value] of [["site_logo_asset", { mime, data: bytes.toString("base64"), hash }], ["site_logo_url", url]] as const) {
      await tx.insert(settings).values({ key, value }).onConflictDoUpdate({ target: settings.key, set: { value } });
    }
  });
  invalidateSettingsCache();
  return NextResponse.json({ ok: true, url });
}
