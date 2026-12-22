import { isDemoMode } from "@/lib/demo";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { chatConversations, chatMessages, properties, users } from "@/db/schema";
import { and, asc, desc, eq, lte, sql } from "drizzle-orm";
import { filterText, getBannedWords } from "@/lib/extraSeed";
import { sendTemplateSms } from "@/lib/sms";
import { notify } from "@/lib/notifications";
import { getSessionUser, isValidIranianMobile, normalizePhone } from "@/lib/auth";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

// GET /api/chat?conversationId=1  -> messages
// GET /api/chat?propertyId=1&guestPhone=... -> find or return null
export async function GET(req: Request) {
  const url = new URL(req.url);
  const conversationId = url.searchParams.get("conversationId");
  const propertyId = url.searchParams.get("propertyId");
  const guestPhone = url.searchParams.get("guestPhone");

  if (conversationId) {
    const conv = await db.select().from(chatConversations).where(eq(chatConversations.id, Number(conversationId))).limit(1);
    if (!conv[0]) return NextResponse.json({ ok: false, error: "گفتگو پیدا نشد" }, { status: 404 });
    // Conversation ids are sequential, so reading by id alone would leak other
    // guests' chats. Require knowledge of the guest phone or a verified session.
    const session = await getSessionUser();
    const phoneMatches = !!guestPhone && normalizePhone(guestPhone) === normalizePhone(conv[0].guestPhone);
    if (!session?.isVerified && !phoneMatches) {
      return NextResponse.json({ ok: false, error: "برای مشاهده گفتگو، شماره موبایل لازم است" }, { status: 403 });
    }
    const msgs = await db
      .select()
      .from(chatMessages)
      .where(
        and(
          eq(chatMessages.conversationId, Number(conversationId)),
          lte(chatMessages.createdAt, sql`now()`) // hide future-scheduled messages until they're due
        )
      )
      .orderBy(asc(chatMessages.createdAt));
    return NextResponse.json({ ok: true, conversation: conv[0], messages: msgs });
  }

  if (propertyId && guestPhone) {
    const conv = await db
      .select()
      .from(chatConversations)
      .where(and(eq(chatConversations.propertyId, Number(propertyId)), eq(chatConversations.guestPhone, guestPhone)))
      .orderBy(desc(chatConversations.createdAt))
      .limit(1);
    return NextResponse.json({ ok: true, conversation: conv[0] ?? null });
  }
  return NextResponse.json({ ok: false, error: "پارامتر نامعتبر" }, { status: 400 });
}

// POST /api/chat  { propertyId, guestName, guestPhone, body, sender }
export async function POST(req: Request) {
  if (!checkRateLimit(`chat:${clientIp(req)}`, 30, 60 * 1000)) {
    return NextResponse.json({ ok: false, error: "پیام‌های زیادی ارسال شد. کمی صبر کنید." }, { status: 429 });
  }
  const data = (await req.json().catch(() => null)) as {
    propertyId?: number;
    conversationId?: number;
    guestName?: string;
    guestPhone?: string;
    body?: string;
    sender?: "guest" | "owner";
  } | null;
  if (!data || !data.body || !data.body.trim()) {
    return NextResponse.json({ ok: false, error: "پیام خالی است" }, { status: 400 });
  }
  const sender = data.sender === "owner" ? "owner" : "guest";
  // Owner replies require a verified session belonging to the property owner (or an admin).
  if (sender === "owner") {
    const session = await getSessionUser();
    if (!session?.isVerified) return NextResponse.json({ ok: false, error: "برای پاسخ به گفتگو وارد حساب شوید." }, { status: 401 });
    const prop = data.propertyId
      ? (await db.select({ userId: properties.userId }).from(properties).where(eq(properties.id, data.propertyId)).limit(1))[0]
      : undefined;
    if (session.role !== "admin" && (!prop || prop.userId !== session.id)) {
      return NextResponse.json({ ok: false, error: "فقط مالک ملک می‌تواند به‌عنوان کارشناس پاسخ دهد." }, { status: 403 });
    }
  }

  let convId = data.conversationId ?? 0;
  let conv;
  if (convId) {
    [conv] = await db.select().from(chatConversations).where(eq(chatConversations.id, convId)).limit(1);
    if (!conv) return NextResponse.json({ ok: false, error: "گفتگو نامعتبر" }, { status: 400 });
    // Guests must prove they own this conversation by phone; owners use their session.
    if (sender === "guest" && (!data.guestPhone || normalizePhone(data.guestPhone) !== normalizePhone(conv.guestPhone))) {
      return NextResponse.json({ ok: false, error: "شماره موبایل با این گفتگو مطابقت ندارد." }, { status: 403 });
    }
  } else {
    if (!data.propertyId || !data.guestPhone || !data.guestName || !isValidIranianMobile(data.guestPhone)) {
      return NextResponse.json({ ok: false, error: "اطلاعات مهمان لازم است" }, { status: 400 });
    }
    // Find or create
    const existing = await db
      .select()
      .from(chatConversations)
      .where(and(eq(chatConversations.propertyId, data.propertyId), eq(chatConversations.guestPhone, data.guestPhone)))
      .limit(1);
    if (existing[0]) {
      conv = existing[0];
    } else {
      const [prop] = await db.select().from(properties).where(eq(properties.id, data.propertyId)).limit(1);
      [conv] = await db
        .insert(chatConversations)
        .values({
          propertyId: data.propertyId,
          guestName: data.guestName,
          guestPhone: data.guestPhone,
          ownerName: prop ? "کارشناس آژانس" : "پشتیبانی",
        })
        .returning();
    }
    convId = conv.id;
  }

  if (!conv) return NextResponse.json({ ok: false, error: "گفتگو نامعتبر" }, { status: 400 });

  const words = await getBannedWords("chat");
  const { filtered, hits } = filterText(data.body, words);

  await db.insert(chatMessages).values({
    conversationId: convId,
    sender: data.sender ?? "guest",
    body: filtered,
    filtered: hits.length > 0,
  });

  // Simulate an auto owner-response for demo when guest posts.
  // Schedule it 3 seconds in the future via `createdAt` so client polling picks it up naturally
  // (avoids relying on setTimeout after HTTP response, which is unreliable in serverless).
  if (isDemoMode() && (data.sender ?? "guest") === "guest") {
    const replies = [
      "سلام. بله در دسترس است. برای بازدید هماهنگ می‌کنیم.",
      "ممنون از پیامتون. تا لحظاتی دیگر پاسخ شما را ارسال می‌کنیم.",
      "می‌توانید ساعت مورد نظر بازدید را اعلام کنید؟",
      "ملک بازدید داشته اما هنوز فروخته نشده. مایلید بازدید کنید؟",
    ];
    const replyTime = new Date(Date.now() + 3000);
    await db.insert(chatMessages).values({
      conversationId: convId,
      sender: "owner",
      body: replies[Math.floor(Math.random() * replies.length)],
      createdAt: replyTime,
    });
  }

  await db.update(chatConversations).set({ lastMessageAt: new Date() }).where(eq(chatConversations.id, convId));

  // Notify the property owner (agency/host) about the new chat message
  if ((data.sender ?? "guest") === "guest" && conv.propertyId) {
    const [prop] = await db.select().from(properties).where(eq(properties.id, conv.propertyId)).limit(1);
    if (prop?.userId) {
      const [owner] = await db.select().from(users).where(eq(users.id, prop.userId)).limit(1);
      if (owner) {
        // In-app + push
        await notify({
          userId: owner.id, kind: "chat",
          title: "پیام چت جدید",
          body: `${conv.guestName} در «${prop.title}» پیام داد.`,
          url: "/host/bookings",
          icon: "/icon-192.png",
        });
        // SMS (rate-limited by user preference in a real system)
        await sendTemplateSms("chat_new_message", owner.phone, {
          recipientName: owner.name,
          senderName: conv.guestName,
          propertyTitle: prop.title,
        });
      }
    }
  }

  return NextResponse.json({ ok: true, conversationId: convId, filtered: hits });
}
