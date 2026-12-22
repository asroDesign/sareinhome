import { isDemoMode } from "@/lib/demo";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { otpCodes, users } from "@/db/schema";
import { and, desc, eq, gt } from "drizzle-orm";
import { generateOtp, isValidIranianMobile, normalizePhone } from "@/lib/auth";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";
import { sendOtp } from "@/lib/sms";

export const dynamic = "force-dynamic";

const OTP_TTL_MS = 2 * 60 * 1000; // 2 minutes
const RATE_LIMIT_MS = 60 * 1000; // 1 minute between requests

export async function POST(req: Request) {
  // Per-IP guard against SMS-cost flooding across many phone numbers.
  if (!checkRateLimit(`otp-request:${clientIp(req)}`, 10, 60 * 1000)) {
    return NextResponse.json({ ok: false, error: "درخواست‌های زیادی ارسال شد. کمی صبر کنید." }, { status: 429 });
  }
  const data = (await req.json().catch(() => null)) as { phone?: string } | null;
  if (!data?.phone) return NextResponse.json({ ok: false, error: "شماره الزامی است" }, { status: 400 });

  const phone = normalizePhone(data.phone);
  if (!isValidIranianMobile(phone)) {
    return NextResponse.json({ ok: false, error: "شماره موبایل نامعتبر است" }, { status: 400 });
  }

  // Rate-limit: don't allow more than one OTP per minute per phone
  const [recent] = await db
    .select({ createdAt: otpCodes.createdAt })
    .from(otpCodes)
    .where(and(eq(otpCodes.phone, phone), gt(otpCodes.createdAt, new Date(Date.now() - RATE_LIMIT_MS))))
    .orderBy(desc(otpCodes.createdAt))
    .limit(1);
  if (recent) {
    return NextResponse.json({ ok: false, error: "کد قبلی هنوز معتبر است. لطفاً ۶۰ ثانیه صبر کنید." }, { status: 429 });
  }

  const code = generateOtp();
  await db.insert(otpCodes).values({
    phone,
    code,
    expiresAt: new Date(Date.now() + OTP_TTL_MS),
  });

  const delivery = await sendOtp(phone, code);
  if (!delivery.ok) {
    await db.delete(otpCodes).where(and(eq(otpCodes.phone, phone), eq(otpCodes.code, code)));
    return NextResponse.json({ ok: false, error: "ارسال پیامک انجام نشد. لطفاً با پشتیبانی تماس بگیرید." }, { status: 503 });
  }

  // Auto-create user if not exists (register on first login)
  const existing = await db.select().from(users).where(eq(users.phone, phone)).limit(1);
  if (!existing[0]) {
    await db.insert(users).values({
      phone,
      name: "کاربر جدید",
      role: "user",
    });
  }

  const isSandbox = !process.env.SMS_IR_API_KEY && !process.env.KAVENEGAR_API_KEY;

  return NextResponse.json({
    ok: true,
    phone,
    devCode: isDemoMode() && isSandbox ? code : undefined, // dev-mode: show code so testers can see it
    ttl: OTP_TTL_MS / 1000,
  });
}
