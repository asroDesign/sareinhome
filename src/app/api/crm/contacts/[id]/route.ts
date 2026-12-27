import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { cities, crmContacts } from "@/db/schema";
import { getSessionUser, isValidIranianMobile, normalizePhone } from "@/lib/auth";
import { CRM_CATEGORY_KEYS } from "@/lib/crm-constants";
import { ownContact } from "@/lib/crm-access";
import { parsePrefs } from "@/lib/crm-prefs";

export const dynamic = "force-dynamic";

// PATCH { name?, phone?, category?, dealType?, cityId?, budgetMax?, roomsMin?, areaMin?, nextActionAt?, nextAction? }
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "وارد شوید." }, { status: 401 });
  const id = Number((await params).id);
  const contact = await ownContact(id, user.id);
  if (!contact) return NextResponse.json({ ok: false, error: "مشتری پیدا نشد." }, { status: 404 });
  const data = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!data) return NextResponse.json({ ok: false, error: "درخواست نامعتبر است." }, { status: 400 });

  const patch: Partial<typeof crmContacts.$inferInsert> = { updatedAt: new Date() };
  if (typeof data.name === "string") {
    if (!data.name.trim()) return NextResponse.json({ ok: false, error: "نام نمی‌تواند خالی باشد." }, { status: 400 });
    patch.name = data.name.trim().slice(0, 128);
  }
  if (typeof data.phone === "string") {
    const phone = data.phone.trim() ? normalizePhone(data.phone) : "";
    if (phone && !isValidIranianMobile(phone)) return NextResponse.json({ ok: false, error: "شماره موبایل معتبر نیست." }, { status: 400 });
    patch.phone = phone || null;
  }
  if (typeof data.category === "string") {
    if (!CRM_CATEGORY_KEYS.has(data.category)) return NextResponse.json({ ok: false, error: "دسته‌بندی نامعتبر است." }, { status: 400 });
    patch.category = data.category;
  }

  const prefs = parsePrefs(data);
  if (!prefs.ok) return NextResponse.json({ ok: false, error: prefs.error }, { status: 400 });
  if (prefs.values.cityId) {
    const [city] = await db.select({ id: cities.id }).from(cities).where(eq(cities.id, prefs.values.cityId)).limit(1);
    if (!city) return NextResponse.json({ ok: false, error: "شهر پیدا نشد." }, { status: 400 });
  }
  Object.assign(patch, prefs.values);

  await db.update(crmContacts).set(patch).where(eq(crmContacts.id, id));
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "وارد شوید." }, { status: 401 });
  const id = Number((await params).id);
  if (!(await ownContact(id, user.id))) return NextResponse.json({ ok: false, error: "مشتری پیدا نشد." }, { status: 404 });
  await db.delete(crmContacts).where(eq(crmContacts.id, id));
  return NextResponse.json({ ok: true });
}
