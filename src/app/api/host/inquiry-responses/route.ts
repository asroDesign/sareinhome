import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { submitHostOffer } from "@/lib/inquiry";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user?.isVerified) return NextResponse.json({ ok: false, error: "برای ارسال پیشنهاد، شماره موبایل تأییدشده لازم است." }, { status: 401 });

  const data = (await req.json().catch(() => null)) as {
    inquiryId?: number; propertyId?: number; offerPrice?: number; message?: string; validMinutes?: number;
  } | null;
  if (!data || typeof data.inquiryId !== "number" || !Number.isSafeInteger(data.inquiryId) ||
    typeof data.propertyId !== "number" || !Number.isSafeInteger(data.propertyId) ||
    typeof data.offerPrice !== "number" || !Number.isSafeInteger(data.offerPrice) || data.offerPrice <= 0) {
    return NextResponse.json({ ok: false, error: "مبلغ پیشنهاد و شناسه‌ها را معتبر وارد کنید." }, { status: 400 });
  }

  const result = await submitHostOffer({
    inquiryId: data.inquiryId,
    propertyId: data.propertyId,
    host: user,
    offerPrice: data.offerPrice,
    message: data.message,
    validMinutes: data.validMinutes,
  });
  if (!result.ok) return NextResponse.json({ ok: false, error: result.error }, { status: result.status });
  return NextResponse.json({ ok: true, response: result.response });
}
