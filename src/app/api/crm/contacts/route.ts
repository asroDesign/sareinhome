import { NextResponse } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { crmContactCaseFiles, crmContactProperties, crmContacts, users } from "@/db/schema";
import { getSessionUser, isValidIranianMobile, normalizePhone } from "@/lib/auth";
import { CRM_CATEGORY_KEYS, myCaseFileIds, myPropertyIds } from "@/lib/crm";

export const dynamic = "force-dynamic";

// POST { name?, phone?, category?, userId?, propertyIds?, caseFileIds? }
// With userId, name and phone are taken from that account when not given.
export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "وارد شوید." }, { status: 401 });
  const data = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!data) return NextResponse.json({ ok: false, error: "درخواست نامعتبر است." }, { status: 400 });

  const category = typeof data.category === "string" && CRM_CATEGORY_KEYS.has(data.category) ? data.category : "new";
  const userId = Number(data.userId) || null;
  let name = typeof data.name === "string" ? data.name.trim().slice(0, 128) : "";
  let phone = typeof data.phone === "string" && data.phone.trim() ? normalizePhone(data.phone) : null;
  let source = "manual";

  if (userId) {
    const [account] = await db.select({ id: users.id, name: users.name, phone: users.phone }).from(users).where(eq(users.id, userId)).limit(1);
    if (!account) return NextResponse.json({ ok: false, error: "حساب کاربری پیدا نشد." }, { status: 404 });
    const [existing] = await db.select({ id: crmContacts.id }).from(crmContacts).where(and(eq(crmContacts.ownerId, user.id), eq(crmContacts.userId, userId))).limit(1);
    if (existing) return NextResponse.json({ ok: true, id: existing.id, existed: true });
    name = name || account.name;
    phone = phone || account.phone;
    source = typeof data.source === "string" && ["visitor", "favorite", "viewing"].includes(data.source) ? data.source : "visitor";
  }
  if (!name) return NextResponse.json({ ok: false, error: "نام مشتری را وارد کنید." }, { status: 400 });
  if (phone && !isValidIranianMobile(phone)) return NextResponse.json({ ok: false, error: "شماره موبایل معتبر نیست." }, { status: 400 });
  if (phone) {
    // One client per phone for each agent: the same number is never entered twice.
    const [same] = await db.select({ id: crmContacts.id, name: crmContacts.name }).from(crmContacts).where(and(eq(crmContacts.ownerId, user.id), eq(crmContacts.phone, phone))).limit(1);
    if (same) return NextResponse.json({ ok: false, error: `این شماره قبلاً برای «${same.name}» ثبت شده است.`, existingId: same.id }, { status: 409 });
  }

  const [row] = await db
    .insert(crmContacts)
    .values({ ownerId: user.id, userId, name, phone, category, source })
    .returning({ id: crmContacts.id });

  const propertyIds = await myPropertyIds(user.id, Array.isArray(data.propertyIds) ? data.propertyIds.map(Number) : []);
  if (propertyIds.length) await db.insert(crmContactProperties).values(propertyIds.map((propertyId) => ({ contactId: row.id, propertyId }))).onConflictDoNothing();
  const caseFileIds = await myCaseFileIds(user.id, Array.isArray(data.caseFileIds) ? data.caseFileIds.map(Number) : []);
  if (caseFileIds.length) await db.insert(crmContactCaseFiles).values(caseFileIds.map((caseFileId) => ({ contactId: row.id, caseFileId }))).onConflictDoNothing();

  return NextResponse.json({ ok: true, id: row.id });
}
