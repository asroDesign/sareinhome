import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { mediaAssets, packages as packagesTable } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const purposes = new Set(["property", "property-video", "property-pdf", "blog", "category", "blog-category", "page"]);
const IMAGE_LIMIT = 12 * 1024 * 1024;
const VIDEO_LIMIT = 25 * 1024 * 1024;
const PDF_LIMIT = 20 * 1024 * 1024;

function matchesSignature(bytes: Uint8Array, mime: string) {
  const starts = (...signature: number[]) => signature.every((byte, index) => bytes[index] === byte);
  if (mime === "image/jpeg") return starts(0xff, 0xd8, 0xff);
  if (mime === "image/png") return starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
  if (mime === "image/gif") return starts(0x47, 0x49, 0x46, 0x38);
  if (mime === "image/webp") return starts(0x52, 0x49, 0x46, 0x46) && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  if (mime === "image/avif") return String.fromCharCode(...bytes.slice(4, 12)).includes("ftypavif");
  if (mime === "video/mp4") return String.fromCharCode(...bytes.slice(4, 8)) === "ftyp";
  if (mime === "video/webm") return starts(0x1a, 0x45, 0xdf, 0xa3);
  if (mime === "application/pdf") return String.fromCharCode(...bytes.slice(0, 5)) === "%PDF-";
  return false;
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "برای بارگذاری فایل وارد حساب شوید." }, { status: 401 });

  let form: FormData;
  try { form = await req.formData(); }
  catch { return NextResponse.json({ ok: false, error: "فایل بارگذاری نشد." }, { status: 400 }); }

  const file = form.get("file");
  const purpose = String(form.get("purpose") ?? "");
  if (!(file instanceof File) || !purposes.has(purpose)) return NextResponse.json({ ok: false, error: "فایل یا کاربرد آن معتبر نیست." }, { status: 400 });
  if ((purpose === "blog" || purpose === "blog-category" || purpose === "category" || purpose === "page") && user.role !== "admin") {
    return NextResponse.json({ ok: false, error: "فقط مدیر می‌تواند برای مقاله، دسته‌بندی و صفحه رسانه بارگذاری کند." }, { status: 403 });
  }

  const isVideo = purpose === "property-video";
  const isPdf = purpose === "property-pdf";
  const allowed = isPdf ? ["application/pdf"] : isVideo ? ["video/mp4", "video/webm"] : ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"];
  const limit = isPdf ? PDF_LIMIT : isVideo ? VIDEO_LIMIT : IMAGE_LIMIT;
  if (!allowed.includes(file.type) || file.size < 1 || file.size > limit) {
    const error = isPdf ? "بروشور باید PDF و حداکثر ۲۰ مگابایت باشد." : isVideo ? "ویدیو باید MP4 یا WebM و حداکثر ۲۵ مگابایت باشد." : "تصویر باید JPEG، PNG، WebP، AVIF یا GIF و حداکثر ۱۲ مگابایت باشد.";
    return NextResponse.json({ ok: false, error }, { status: 400 });
  }
  if (isVideo) {
    const packageId = Number(form.get("packageId"));
    if (!Number.isSafeInteger(packageId) || packageId < 1) return NextResponse.json({ ok: false, error: "برای بارگذاری ویدیو، پکیج دارای امکان ویدیو انتخاب کنید." }, { status: 403 });
    const [pkg] = await db.select({ maxVideos: packagesTable.maxVideos }).from(packagesTable).where(eq(packagesTable.id, packageId)).limit(1);
    if (!pkg || pkg.maxVideos < 1) return NextResponse.json({ ok: false, error: "پکیج انتخاب‌شده امکان بارگذاری ویدیو ندارد." }, { status: 403 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!matchesSignature(bytes, file.type)) return NextResponse.json({ ok: false, error: "محتوای فایل با قالب اعلام‌شده سازگار نیست." }, { status: 400 });

  const id = randomUUID();
  const originalName = file.name.replace(/[\\/\u0000-\u001f]/g, "_").slice(-240) || "upload";
  await db.insert(mediaAssets).values({ id, mimeType: file.type, originalName, dataBase64: Buffer.from(bytes).toString("base64"), sizeBytes: bytes.byteLength, uploaderId: user.id });
  return NextResponse.json({ ok: true, id, url: `/api/media/${id}`, mimeType: file.type, name: originalName, size: bytes.byteLength });
}
