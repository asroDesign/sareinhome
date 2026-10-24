import { NextResponse } from "next/server";
import { db } from "@/db";
import { agencies, cities, provinces, properties, users } from "@/db/schema";
import { and, eq, ne, sql } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { slugify } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست." }, { status: 403 });
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id < 1) return NextResponse.json({ ok: false, error: "شناسه آژانس نامعتبر است." }, { status: 400 });
  const data = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!data) return NextResponse.json({ ok: false, error: "اطلاعات آژانس نامعتبر است." }, { status: 400 });

  const name = typeof data.name === "string" ? data.name.trim() : "";
  const slug = typeof data.slug === "string" ? slugify(data.slug).replace(/^-+|-+$/g, "").slice(0, 160) : "";
  const phone = typeof data.phone === "string" ? data.phone.trim() : "";
  const cityId = Number(data.cityId);
  const address = typeof data.address === "string" ? data.address.trim() : "";
  const about = typeof data.about === "string" ? data.about.trim() : "";
  const ownerId = data.ownerId == null || data.ownerId === "" ? null : Number(data.ownerId);

  if (name.length < 2 || name.length > 200) return NextResponse.json({ ok: false, error: "نام آژانس باید بین ۲ تا ۲۰۰ نویسه باشد." }, { status: 400 });
  if (!slug || !/^[\p{L}\p{N}-]+$/u.test(slug)) return NextResponse.json({ ok: false, error: "نشانی صفحه معتبر نیست." }, { status: 400 });
  if (phone.length > 32 || (phone && !/^[0-9۰-۹+()\-\s]+$/u.test(phone))) return NextResponse.json({ ok: false, error: "شماره تلفن معتبر نیست." }, { status: 400 });
  if (address.length > 1000 || about.length > 10000) return NextResponse.json({ ok: false, error: "یکی از فیلدها از حد مجاز بلندتر است." }, { status: 400 });
  if (!Number.isSafeInteger(cityId) || cityId < 1) return NextResponse.json({ ok: false, error: "شهر آژانس را انتخاب کنید." }, { status: 400 });

  const [location] = await db.select({ city: cities.name, province: provinces.name }).from(cities).leftJoin(provinces, eq(cities.provinceId, provinces.id)).where(eq(cities.id, cityId)).limit(1);
  if (!location) return NextResponse.json({ ok: false, error: "شهر انتخاب‌شده پیدا نشد." }, { status: 404 });
  if (ownerId !== null) {
    if (!Number.isSafeInteger(ownerId) || ownerId < 1) return NextResponse.json({ ok: false, error: "حساب مدیر آژانس معتبر نیست." }, { status: 400 });
    const [owner] = await db.select({ id: users.id }).from(users).where(and(eq(users.id, ownerId), eq(users.role, "agency"))).limit(1);
    if (!owner) return NextResponse.json({ ok: false, error: "حساب کاربری پیدا نشد." }, { status: 404 });
    const [linked] = await db.select({ id: agencies.id }).from(agencies).where(and(eq(agencies.ownerId, ownerId), ne(agencies.id, id))).limit(1);
    if (linked) return NextResponse.json({ ok: false, error: "این حساب از قبل به یک آژانس دیگر متصل است." }, { status: 409 });
  }

  try {
    const [agency] = await db.update(agencies).set({
      ownerId,
      slug,
      name,
      phone: phone || null,
      city: location.city,
      province: location.province || null,
      address: address || null,
      about: about || null,
    }).where(eq(agencies.id, id)).returning({ id: agencies.id, slug: agencies.slug });
    if (!agency) return NextResponse.json({ ok: false, error: "آژانس پیدا نشد." }, { status: 404 });
    return NextResponse.json({ ok: true, agency });
  } catch (error) {
    if ((error as { code?: string })?.code === "23505") return NextResponse.json({ ok: false, error: "این نشانی صفحه قبلاً استفاده شده است." }, { status: 409 });
    return NextResponse.json({ ok: false, error: "ذخیره اطلاعات آژانس انجام نشد." }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست." }, { status: 403 });
  const { id } = await params;
  if (!Number.isSafeInteger(Number(id)) || Number(id) < 1) return NextResponse.json({ ok: false }, { status: 400 });
  const [row] = await db.execute<{ c: number }>(sql`select count(*)::int as c from properties where agency_id = ${Number(id)}`).then((r) => r.rows);
  if ((row?.c ?? 0) > 0) return NextResponse.json({ ok: false, error: `این آژانس ${row?.c} آگهی دارد` }, { status: 409 });
  void properties;
  await db.delete(agencies).where(eq(agencies.id, Number(id)));
  return NextResponse.json({ ok: true });
}
