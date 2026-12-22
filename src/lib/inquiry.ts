import { randomBytes } from "crypto";
import { and, eq, lt } from "drizzle-orm";
import { db } from "@/db";
import { categories, inquiries, inquiryInvites, inquiryResponses, properties, users } from "@/db/schema";
import type { SessionUser } from "@/lib/auth";
import { hostCanOperate } from "@/lib/host-access";
import { findAvailableInquiryMatches } from "@/lib/inquiry-matching";
import { notify } from "@/lib/notifications";
import { sendTemplateSms } from "@/lib/sms";

export { INQUIRY_WINDOW_MS, INQUIRY_WINDOW_MINUTES, OFFER_VALIDITY_OPTIONS, clampOfferValidity } from "./inquiry-constants";
import { clampOfferValidity } from "./inquiry-constants";

export type InquiryRow = typeof inquiries.$inferSelect;

export function isInquiryAccepting(inquiry: InquiryRow, now = new Date()): boolean {
  return inquiry.status === "open" && inquiry.expiresAt.getTime() > now.getTime();
}

export function inquiryRemainingMs(inquiry: InquiryRow, now = new Date()): number {
  return Math.max(0, inquiry.expiresAt.getTime() - now.getTime());
}

/** Lazily expire open inquiries whose 20-minute window has passed. */
export async function expireStaleInquiries(): Promise<void> {
  await db.update(inquiries)
    .set({ status: "expired" })
    .where(and(eq(inquiries.status, "open"), lt(inquiries.expiresAt, new Date())));
}

/** Lazily expire offered responses whose host-set validity has passed. */
export async function expireStaleResponses(): Promise<void> {
  await db.update(inquiryResponses)
    .set({ status: "expired" })
    .where(and(eq(inquiryResponses.status, "offered"), lt(inquiryResponses.expiresAt, new Date())));
}

export function isResponseBookable(response: { status: string; expiresAt: Date | null }, now = new Date()): boolean {
  return response.status === "offered" && (!response.expiresAt || response.expiresAt.getTime() > now.getTime());
}

export function shortInviteToken(): string {
  return randomBytes(9).toString("base64url"); // 12 chars, URL-safe
}

export function inviteShortUrl(baseUrl: string, token: string): string {
  return `${baseUrl.replace(/\/$/, "")}/r/${token}`;
}

/** Create (or return existing) invite for a host. */
export async function getOrCreateInvite(inquiryId: number, hostId: number) {
  const [existing] = await db.select().from(inquiryInvites)
    .where(and(eq(inquiryInvites.inquiryId, inquiryId), eq(inquiryInvites.hostId, hostId))).limit(1);
  if (existing) return existing;
  const [row] = await db.insert(inquiryInvites)
    .values({ token: shortInviteToken(), inquiryId, hostId })
    .onConflictDoNothing()
    .returning();
  if (row) return row;
  const [again] = await db.select().from(inquiryInvites)
    .where(and(eq(inquiryInvites.inquiryId, inquiryId), eq(inquiryInvites.hostId, hostId))).limit(1);
  return again;
}

export type SubmitOfferResult =
  | { ok: true; response: typeof inquiryResponses.$inferSelect }
  | { ok: false; status: number; error: string };

/**
 * Shared host-offer submission used by the host panel API and the public
 * short-link page. Enforces: verified + operating host, property ownership,
 * daily category, inquiry still inside its 20-minute window, availability
 * re-check, and one offer per host+property.
 */
export async function submitHostOffer(args: {
  inquiryId: number;
  propertyId: number;
  host: SessionUser;
  offerPrice: number;
  message?: string | null;
  validMinutes?: number;
  inviteId?: number;
}): Promise<SubmitOfferResult> {
  const { inquiryId, propertyId, host } = args;
  if (!Number.isSafeInteger(args.offerPrice) || args.offerPrice <= 0) {
    return { ok: false, status: 400, error: "مبلغ پیشنهاد را معتبر وارد کنید." };
  }
  const [prop] = await db.select({ p: properties, dealType: categories.dealType })
    .from(properties).innerJoin(categories, eq(properties.categoryId, categories.id))
    .where(eq(properties.id, propertyId)).limit(1);
  if (!prop) return { ok: false, status: 404, error: "ملک پیدا نشد." };
  if (prop.dealType !== "daily") return { ok: false, status: 400, error: "این ملک برای رزرو روزانه نیست." };
  if (host.role !== "admin" && prop.p.userId !== host.id) return { ok: false, status: 403, error: "این ملک متعلق به شما نیست." };
  if (host.role !== "admin" && !(await hostCanOperate(host.id))) {
    return { ok: false, status: 403, error: "تا تأیید احراز هویت میزبان امکان پاسخ به استعلام نیست." };
  }

  const [inq] = await db.select().from(inquiries).where(eq(inquiries.id, inquiryId)).limit(1);
  if (!inq) return { ok: false, status: 404, error: "استعلام پیدا نشد." };
  if (!isInquiryAccepting(inq)) {
    return { ok: false, status: 410, error: "مهلت ۲۰ دقیقه‌ای پاسخ به این استعلام پایان یافته است." };
  }
  if (!inq.cityId) return { ok: false, status: 400, error: "شهر استعلام مشخص نیست." };

  const matches = await findAvailableInquiryMatches({ cityId: inq.cityId, checkIn: inq.checkIn, checkOut: inq.checkOut, guests: inq.guests });
  if (host.role !== "admin" && !matches.some((m) => m.propertyId === prop.p.id && m.hostId === host.id)) {
    return { ok: false, status: 409, error: "این اقامتگاه دیگر برای تاریخ و ظرفیت درخواستی آزاد نیست." };
  }
  const [dup] = await db.select().from(inquiryResponses)
    .where(and(eq(inquiryResponses.inquiryId, inquiryId), eq(inquiryResponses.propertyId, propertyId))).limit(1);
  if (dup) return { ok: false, status: 409, error: "برای این اقامتگاه قبلاً پیشنهاد ثبت کرده‌اید." };

  const expiresAt = new Date(Date.now() + clampOfferValidity(args.validMinutes) * 60 * 1000);
  const [row] = await db.insert(inquiryResponses).values({
    inquiryId: inq.id,
    propertyId: prop.p.id,
    hostName: host.name,
    hostPhone: host.phone,
    offerPrice: args.offerPrice,
    message: args.message?.trim().slice(0, 1000) || null,
    status: "offered",
    expiresAt,
  }).returning();

  if (args.inviteId) {
    await db.update(inquiryInvites).set({ status: "accepted", respondedAt: new Date() })
      .where(eq(inquiryInvites.id, args.inviteId));
  }
  await notifyGuestOfOffer(inq, host, args.offerPrice);
  return { ok: true, response: row };
}

export async function notifyGuestOfOffer(inq: InquiryRow, host: { name: string; phone: string }, offerPrice: number): Promise<void> {
  await sendTemplateSms("inquiry_response_for_guest", inq.requesterPhone, {
    guestName: inq.requesterName, hostName: host.name, offerPrice: offerPrice.toLocaleString("en-US"),
  }).catch(() => null);
  const [guestUser] = await db.select().from(users).where(eq(users.phone, inq.requesterPhone)).limit(1);
  if (guestUser) {
    await notify({
      userId: guestUser.id, kind: "inquiry",
      title: "پیشنهاد جدید برای استعلام اقامتگاه",
      body: `${host.name} — قیمت پیشنهادی: ${offerPrice.toLocaleString("en-US")} تومان`,
      url: `/inquiry?id=${inq.id}`, icon: "Calendar1",
    }).catch(() => null);
  }
}

/** Mark an invite as rejected by its host (only while the inquiry is live). */
export async function rejectInvite(inviteId: number): Promise<{ ok: boolean; status: number; error?: string }> {
  const [invite] = await db.select().from(inquiryInvites).where(eq(inquiryInvites.id, inviteId)).limit(1);
  if (!invite) return { ok: false, status: 404, error: "لینک نامعتبر است." };
  if (invite.status !== "pending") return { ok: false, status: 409, error: "این درخواست قبلاً پاسخ داده شده است." };
  const [inq] = await db.select().from(inquiries).where(eq(inquiries.id, invite.inquiryId)).limit(1);
  if (!inq || !isInquiryAccepting(inq)) {
    await db.update(inquiryInvites).set({ status: "expired" }).where(eq(inquiryInvites.id, inviteId));
    return { ok: false, status: 410, error: "مهلت پاسخ به این استعلام پایان یافته است." };
  }
  await db.update(inquiryInvites).set({ status: "rejected", respondedAt: new Date() }).where(eq(inquiryInvites.id, inviteId));
  return { ok: true, status: 200 };
}
