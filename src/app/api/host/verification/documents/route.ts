import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { hostDocuments } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
const DOC_TITLES: Record<string, string> = {
  national_card: "کارت ملی (پشت و رو)", birth_certificate: "صفحه اول شناسنامه", official_gazette: "روزنامه رسمی شرکت",
  signatory_id: "مدرک هویتی صاحبان امضای مجاز", business_license: "مجوز فعالیت", bank_letter: "گواهی حساب بانکی", other: "سایر مدارک",
};
const MIME_TYPES = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp"]);

export async function POST(req: Request) {
  const host = await getSessionUser();
  if (!host || !["host", "admin"].includes(host.role)) return NextResponse.json({ ok: false }, { status: 403 });
  const data = await req.formData().catch(() => null);
  const file = data?.get("file");
  if (!(file instanceof File) || file.size <= 0 || file.size > 5 * 1024 * 1024 || !MIME_TYPES.has(file.type)) {
    return NextResponse.json({ ok: false, error: "فایل باید PDF یا تصویر JPG، PNG یا WebP و حداکثر ۵ مگابایت باشد." }, { status: 400 });
  }
  const docId = Number(data?.get("docId") ?? 0);
  const type = String(data?.get("type") ?? "other");
  const title = String(data?.get("title") ?? DOC_TITLES[type] ?? DOC_TITLES.other).trim().slice(0, 160);
  const fileData = Buffer.from(await file.arrayBuffer()).toString("base64");
  if (docId) {
    const [doc] = await db.select().from(hostDocuments).where(and(eq(hostDocuments.id, docId), eq(hostDocuments.hostId, host.id))).limit(1);
    if (!doc || !["requested", "rejected", "pending"].includes(doc.status)) return NextResponse.json({ ok: false, error: "این مدرک برای بارگذاری در دسترس نیست." }, { status: 404 });
    await db.update(hostDocuments).set({ fileName: file.name.slice(0, 240), mimeType: file.type, fileData, status: "pending", uploadedAt: new Date(), reviewNote: null }).where(eq(hostDocuments.id, doc.id));
    return NextResponse.json({ ok: true, id: doc.id });
  }
  const [doc] = await db.insert(hostDocuments).values({ hostId: host.id, type: DOC_TITLES[type] ? type : "other", title, fileName: file.name.slice(0, 240), mimeType: file.type, fileData, status: "pending", uploadedAt: new Date() }).returning({ id: hostDocuments.id });
  return NextResponse.json({ ok: true, id: doc.id }, { status: 201 });
}
