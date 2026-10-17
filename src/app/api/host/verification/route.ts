import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { hostDocuments, hostProfiles } from "@/db/schema";
import { getSessionUser, normalizePhone } from "@/lib/auth";

export const dynamic = "force-dynamic";
const faToEn = (s: string) => s.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
const requiredFields: Record<string, string[]> = {
  individual: ["firstName", "lastName", "nationalCode", "mobile", "postalCode", "address"],
  legal: ["companyName", "companyType", "registrationNumber", "nationalId", "economicCode", "ceoName", "ceoNationalCode", "signatories", "phone", "postalCode", "address"],
};

export async function GET() {
  const user = await getSessionUser();
  if (!user || !["host", "admin"].includes(user.role)) return NextResponse.json({ ok: false }, { status: 403 });
  const [profile] = await db.select().from(hostProfiles).where(eq(hostProfiles.hostId, user.id)).limit(1);
  const docs = await db.select().from(hostDocuments).where(eq(hostDocuments.hostId, user.id)).orderBy(hostDocuments.createdAt);
  return NextResponse.json({ ok: true, profile: profile ?? null, documents: docs.map(({ fileData, ...doc }) => doc) });
}

export async function PUT(req: Request) {
  const user = await getSessionUser();
  if (!user || !["host", "admin"].includes(user.role)) return NextResponse.json({ ok: false }, { status: 403 });
  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ ok: false, error: "اطلاعات معتبر نیست." }, { status: 400 });
  const entityType = body.entityType === "legal" ? "legal" : "individual";
  const profile = Object.fromEntries(Object.entries(body.profile as Record<string, unknown> ?? {}).map(([key, value]) => [key, String(value ?? "").trim().slice(0, key === "address" || key === "signatories" ? 500 : 160)]));
  const accountHolder = String(body.accountHolder ?? "").trim().slice(0, 200);
  const bankAccount = faToEn(String(body.bankAccount ?? "")).replace(/\s/g, "").slice(0, 40);
  const iban = faToEn(String(body.iban ?? "")).replace(/\s/g, "").toUpperCase();
  const [current] = await db.select().from(hostProfiles).where(eq(hostProfiles.hostId, user.id)).limit(1);
  const changed = !current || current.entityType !== entityType || JSON.stringify(current.profile) !== JSON.stringify(profile) || current.accountHolder !== accountHolder || current.bankAccount !== bankAccount || current.iban !== iban;
  if (!/^\d{6,30}$/.test(bankAccount) || !validIranIban(iban)) return NextResponse.json({ ok: false, error: "شماره حساب و شبای معتبر وارد کنید." }, { status: 400 });
  if (!accountHolder) return NextResponse.json({ ok: false, error: "نام صاحب حساب الزامی است." }, { status: 400 });
  if (body.submit === true) {
    const missing = requiredFields[entityType].filter((key) => !profile[key]);
    if (missing.length) return NextResponse.json({ ok: false, error: "اطلاعات هویتی الزامی را کامل کنید." }, { status: 400 });
    const docs = await db.select().from(hostDocuments).where(eq(hostDocuments.hostId, user.id));
    const requiredDocTypes = entityType === "legal" ? ["official_gazette", "signatory_id"] : ["national_card", "birth_certificate"];
    const missingDocs = requiredDocTypes.filter((type) => !docs.some((doc) => doc.type === type && doc.fileData && doc.status !== "rejected"));
    if (missingDocs.length) return NextResponse.json({ ok: false, error: "مدارک هویتی الزامی را بارگذاری کنید." }, { status: 400 });
    if (entityType === "individual" && !validNationalCode(profile.nationalCode)) return NextResponse.json({ ok: false, error: "کد ملی معتبر نیست." }, { status: 400 });
    if (entityType === "individual" && normalizePhone(profile.mobile ?? "") !== normalizePhone(user.phone)) return NextResponse.json({ ok: false, error: "شماره موبایل شخص حقیقی باید همان شماره احرازشده حساب باشد." }, { status: 400 });
    if (entityType === "legal" && (!/^\d{11}$/.test(faToEn(profile.nationalId ?? "")) || !validNationalCode(profile.ceoNationalCode ?? ""))) return NextResponse.json({ ok: false, error: "شناسه ملی شرکت یا کد ملی مدیرعامل معتبر نیست." }, { status: 400 });
    if (!/^\d{10}$/.test(faToEn(profile.postalCode ?? ""))) return NextResponse.json({ ok: false, error: "کد پستی باید ۱۰ رقم باشد." }, { status: 400 });
    const accountName = entityType === "legal" ? profile.companyName : `${profile.firstName} ${profile.lastName}`;
    if (accountHolder.replace(/\s/g, "") !== accountName.replace(/\s/g, "")) return NextResponse.json({ ok: false, error: "نام صاحب حساب باید با نام شخص یا شرکت یکسان باشد." }, { status: 400 });
    const identityStatus = current?.identityStatus === "verified" && !changed ? "verified" : "submitted";
    await db.insert(hostProfiles).values({ hostId: user.id, entityType, profile, accountHolder, bankAccount, iban, identityStatus, activityBlocked: identityStatus !== "verified" || (changed && current?.activityBlocked) , updatedAt: new Date() })
      .onConflictDoUpdate({ target: hostProfiles.hostId, set: { entityType, profile, accountHolder, bankAccount, iban, identityStatus, activityBlocked: current?.activityBlocked || identityStatus !== "verified", blockReason: identityStatus !== "verified" ? "پرونده در انتظار بررسی مدیر است." : current?.blockReason, updatedAt: new Date() } });
  } else {
    await db.insert(hostProfiles).values({ hostId: user.id, entityType, profile, accountHolder, bankAccount, iban, identityStatus: changed && current?.identityStatus === "verified" ? "submitted" : current?.identityStatus ?? "incomplete", activityBlocked: changed && current?.identityStatus === "verified" ? true : current?.activityBlocked ?? true, blockReason: changed && current?.identityStatus === "verified" ? "اطلاعات پرونده تغییر کرده و منتظر بررسی مدیر است." : current?.blockReason, updatedAt: new Date() })
      .onConflictDoUpdate({ target: hostProfiles.hostId, set: { entityType, profile, accountHolder, bankAccount, iban, identityStatus: changed && current?.identityStatus === "verified" ? "submitted" : current?.identityStatus ?? "incomplete", activityBlocked: changed && current?.identityStatus === "verified" ? true : current?.activityBlocked ?? true, blockReason: changed && current?.identityStatus === "verified" ? "اطلاعات پرونده تغییر کرده و منتظر بررسی مدیر است." : current?.blockReason, updatedAt: new Date() } });
  }
  return NextResponse.json({ ok: true });
}

function validNationalCode(input: string) {
  const code = faToEn(input);
  if (!/^\d{10}$/.test(code) || /^(\d)\1{9}$/.test(code)) return false;
  const sum = code.slice(0, 9).split("").reduce((total, digit, index) => total + Number(digit) * (10 - index), 0) % 11;
  return Number(code[9]) === (sum < 2 ? sum : 11 - sum);
}

function validIranIban(iban: string) {
  if (!/^IR\d{24}$/.test(iban)) return false;
  const rearranged = `${iban.slice(4)}1827${iban.slice(2, 4)}`;
  let remainder = 0;
  for (const digit of rearranged) remainder = (remainder * 10 + Number(digit)) % 97;
  return remainder === 1;
}
