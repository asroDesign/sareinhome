import { NextResponse } from "next/server";
import { db } from "@/db";
import { categories, inquiries, inquiryResponses, properties } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { sendTemplateSms } from "@/lib/sms";
import { notify } from "@/lib/notifications";
import { users } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "لطفاً وارد شوید" }, { status: 401 });

  const data = (await req.json().catch(() => null)) as {
    inquiryId?: number; propertyId?: number; offerPrice?: number; message?: string;
    hostName?: string; hostPhone?: string;
  } | null;
  if (!data?.inquiryId || !data.propertyId || !data.offerPrice) {
    return NextResponse.json({ ok: false, error: "اطلاعات ناقص" }, { status: 400 });
  }

  // Ownership + category check
  const [prop] = await db
    .select({ p: properties, dealType: categories.dealType })
    .from(properties)
    .innerJoin(categories, eq(properties.categoryId, categories.id))
    .where(eq(properties.id, data.propertyId))
    .limit(1);
  if (!prop) return NextResponse.json({ ok: false, error: "ملک پیدا نشد" }, { status: 404 });
  if (prop.dealType !== "daily") return NextResponse.json({ ok: false, error: "این ملک برای رزرو روزانه نیست" }, { status: 400 });
  if (user.role !== "admin" && prop.p.userId !== user.id) return NextResponse.json({ ok: false, error: "این ملک متعلق به شما نیست" }, { status: 403 });

  const [inq] = await db.select().from(inquiries).where(eq(inquiries.id, data.inquiryId)).limit(1);
  if (!inq) return NextResponse.json({ ok: false, error: "استعلام پیدا نشد" }, { status: 404 });

  // Prevent duplicate response by same host+property
  const [dup] = await db.select().from(inquiryResponses).where(and(eq(inquiryResponses.inquiryId, data.inquiryId), eq(inquiryResponses.propertyId, data.propertyId))).limit(1);
  if (dup) return NextResponse.json({ ok: false, error: "قبلاً برای این استعلام پاسخ داده‌اید" }, { status: 409 });

  const [row] = await db.insert(inquiryResponses).values({
    inquiryId: inq.id,
    propertyId: prop.p.id,
    hostName: data.hostName || user.name,
    hostPhone: data.hostPhone || user.phone,
    offerPrice: data.offerPrice,
    message: data.message ?? null,
    status: "offered",
  }).returning();

  // SMS to requester (template)
  await sendTemplateSms("inquiry_response_for_guest", inq.requesterPhone, {
    guestName: inq.requesterName,
    hostName: user.name,
    offerPrice: data.offerPrice.toLocaleString("en-US"),
  });

  // In-app + push notification if the guest is a registered user
  const [guestUser] = await db.select().from(users).where(eq(users.phone, inq.requesterPhone)).limit(1);
  if (guestUser) {
    await notify({
      userId: guestUser.id, kind: "inquiry",
      title: "💬 پاسخ جدید به استعلام",
      body: `${user.name} — قیمت پیشنهادی: ${data.offerPrice.toLocaleString("en-US")} تومان`,
      url: `/inquiry?id=${inq.id}`, icon: "🎯",
    });
  }

  return NextResponse.json({ ok: true, response: row });
}
