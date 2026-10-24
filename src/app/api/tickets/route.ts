import { NextResponse } from "next/server";
import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { agencies, ticketMessages, tickets } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

async function canViewTicket(user: NonNullable<Awaited<ReturnType<typeof getSessionUser>>>, ticket: typeof tickets.$inferSelect) {
  if (user.role === "admin" || ticket.userId === user.id) return true;
  if (!ticket.agencyId) return false;
  const [agency] = await db.select({ ownerId: agencies.ownerId }).from(agencies).where(eq(agencies.id, ticket.agencyId)).limit(1);
  return agency?.ownerId === user.id;
}

export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "برای مشاهده تیکت وارد شوید." }, { status: 401 });
  const url = new URL(req.url);
  const id = Number(url.searchParams.get("id") ?? 0);
  if (id) {
    const [ticket] = await db.select().from(tickets).where(eq(tickets.id, id)).limit(1);
    if (!ticket) return NextResponse.json({ ok: false, error: "تیکت پیدا نشد." }, { status: 404 });
    if (!(await canViewTicket(user, ticket))) return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست." }, { status: 403 });
    const messages = await db.select().from(ticketMessages).where(eq(ticketMessages.ticketId, ticket.id)).orderBy(asc(ticketMessages.createdAt));
    return NextResponse.json({ ok: true, ticket, messages });
  }
  if (user.role === "admin") {
    const list = await db.select().from(tickets).orderBy(desc(tickets.createdAt)).limit(100);
    return NextResponse.json({ ok: true, tickets: list });
  }
  if (user.role === "agency") {
    const [agency] = await db.select({ id: agencies.id }).from(agencies).where(eq(agencies.ownerId, user.id)).limit(1);
    const list = agency ? await db.select().from(tickets).where(eq(tickets.agencyId, agency.id)).orderBy(desc(tickets.createdAt)).limit(100) : [];
    return NextResponse.json({ ok: true, tickets: list });
  }
  const list = await db.select().from(tickets).where(eq(tickets.userId, user.id)).orderBy(desc(tickets.createdAt)).limit(100);
  return NextResponse.json({ ok: true, tickets: list });
}

export async function POST(req: Request) {
  const data = (await req.json().catch(() => null)) as {
    ticketId?: number;
    agencyId?: number;
    userName?: string;
    userPhone?: string;
    category?: string;
    priority?: string;
    subject?: string;
    body?: string;
    rating?: number;
  } | null;
  if (!data) return NextResponse.json({ ok: false, error: "درخواست نامعتبر است." }, { status: 400 });
  const user = await getSessionUser();

  if (data.ticketId) {
    if (!user) return NextResponse.json({ ok: false, error: "برای پاسخ به تیکت وارد شوید." }, { status: 401 });
    const body = typeof data.body === "string" ? data.body.trim() : "";
    if (!body || body.length > 5000) return NextResponse.json({ ok: false, error: "متن پیام باید بین ۱ تا ۵۰۰۰ نویسه باشد." }, { status: 400 });
    const [ticket] = await db.select().from(tickets).where(eq(tickets.id, Number(data.ticketId))).limit(1);
    if (!ticket) return NextResponse.json({ ok: false, error: "تیکت پیدا نشد." }, { status: 404 });

    let sender: "user" | "agency" | "admin" | null = null;
    if (user.role === "admin") sender = "admin";
    else if (ticket.userId === user.id) sender = "user";
    else if (ticket.agencyId) {
      const [agency] = await db.select({ ownerId: agencies.ownerId }).from(agencies).where(eq(agencies.id, ticket.agencyId)).limit(1);
      if (agency?.ownerId === user.id) sender = "agency";
    }
    if (!sender) return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست." }, { status: 403 });
    if (ticket.status === "closed" && sender !== "admin") return NextResponse.json({ ok: false, error: "این تیکت بسته شده است." }, { status: 409 });

    await db.insert(ticketMessages).values({ ticketId: ticket.id, sender, body });
    if (sender !== "admin") await db.update(tickets).set({ status: "open" }).where(eq(tickets.id, ticket.id));
    if (typeof data.rating === "number" && sender === "user") {
      await db.update(tickets).set({ rating: Math.min(5, Math.max(1, Math.round(data.rating))), status: "closed" }).where(eq(tickets.id, ticket.id));
    }
    return NextResponse.json({ ok: true });
  }

  const subject = typeof data.subject === "string" ? data.subject.trim() : "";
  const body = typeof data.body === "string" ? data.body.trim() : "";
  if (subject.length < 3 || subject.length > 240 || body.length < 1 || body.length > 5000) return NextResponse.json({ ok: false, error: "موضوع یا متن تیکت معتبر نیست." }, { status: 400 });

  const agencyId = Number(data.agencyId ?? 0);
  if (agencyId) {
    if (!user?.isVerified) return NextResponse.json({ ok: false, error: "برای ارسال پیام به آژانس، ورود و تأیید شماره موبایل لازم است." }, { status: 401 });
    const [agency] = await db.select({ id: agencies.id, ownerId: agencies.ownerId }).from(agencies).where(eq(agencies.id, agencyId)).limit(1);
    if (!agency) return NextResponse.json({ ok: false, error: "آژانس پیدا نشد." }, { status: 404 });
    if (agency.ownerId === user.id) return NextResponse.json({ ok: false, error: "برای ارسال پیام به آژانس دیگر از این فرم استفاده کنید." }, { status: 400 });
    const [ticket] = await db.insert(tickets).values({
      userId: user.id,
      agencyId: agency.id,
      userName: user.name,
      userPhone: user.phone,
      category: "agency",
      priority: "normal",
      subject,
      body,
    }).returning({ id: tickets.id });
    await db.insert(ticketMessages).values({ ticketId: ticket.id, sender: "user", body });
    return NextResponse.json({ ok: true, id: ticket.id }, { status: 201 });
  }

  const userName = typeof data.userName === "string" ? data.userName.trim() : user?.name ?? "";
  const userPhone = typeof data.userPhone === "string" ? data.userPhone.trim() : user?.phone ?? "";
  if (!userName || !userPhone || userName.length > 120 || userPhone.length > 32) return NextResponse.json({ ok: false, error: "نام و شماره تماس معتبر وارد کنید." }, { status: 400 });
  const [ticket] = await db.insert(tickets).values({
    userId: user?.id ?? null,
    userName,
    userPhone,
    category: data.category ?? "other",
    priority: data.priority ?? "normal",
    subject,
    body,
  }).returning({ id: tickets.id });
  await db.insert(ticketMessages).values({ ticketId: ticket.id, sender: "user", body });
  return NextResponse.json({ ok: true, id: ticket.id }, { status: 201 });
}
