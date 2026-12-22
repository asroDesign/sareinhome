import { NextResponse } from "next/server";
import { db } from "@/db";
import { otpCodes, users } from "@/db/schema";
import { and, desc, eq, gt } from "drizzle-orm";
import { createSession, isValidIranianMobile, normalizePhone } from "@/lib/auth";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const data = (await req.json().catch(() => null)) as { phone?: string; code?: string } | null;
  if (!data?.phone || !data.code) {
    return NextResponse.json({ ok: false, error: "اطلاعات ناقص" }, { status: 400 });
  }
  const phone = normalizePhone(data.phone);
  if (!isValidIranianMobile(phone)) return NextResponse.json({ ok: false, error: "شماره نامعتبر" }, { status: 400 });

  const [otp] = await db
    .select()
    .from(otpCodes)
    .where(and(eq(otpCodes.phone, phone), eq(otpCodes.verified, false), gt(otpCodes.expiresAt, new Date())))
    .orderBy(desc(otpCodes.createdAt))
    .limit(1);

  if (!otp) return NextResponse.json({ ok: false, error: "کدی برای این شماره ارسال نشده یا منقضی شده" }, { status: 400 });
  if (otp.attempts >= 5) return NextResponse.json({ ok: false, error: "تعداد تلاش‌های مجاز به پایان رسید" }, { status: 429 });
  if (otp.code !== data.code.trim()) {
    await db.update(otpCodes).set({ attempts: otp.attempts + 1 }).where(eq(otpCodes.id, otp.id));
    return NextResponse.json({ ok: false, error: "کد وارد شده اشتباه است" }, { status: 400 });
  }

  await db.update(otpCodes).set({ verified: true }).where(eq(otpCodes.id, otp.id));

  let [user] = await db.select().from(users).where(eq(users.phone, phone)).limit(1);
  if (!user) {
    [user] = await db.insert(users).values({ phone, name: "کاربر جدید", role: "user", isVerified: true }).returning();
  } else if (!user.isVerified) {
    await db.update(users).set({ isVerified: true }).where(eq(users.id, user.id));
  }

  // ─── Build the response first, then set the cookie on it ─────────────
  // Setting the cookie directly on the NextResponse object is the most
  // reliable way to guarantee the Set-Cookie header is present in the
  // outgoing response (some Next.js versions drop `cookies().set()` when
  // the handler returns `NextResponse.json(...)`).
  const response = NextResponse.json({
    ok: true,
    user: { id: user.id, name: user.name, phone: user.phone, role: user.role },
  });
  await createSession(user.id, user.role, response);
  return response;
}
