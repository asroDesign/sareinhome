import { NextResponse } from "next/server";
import { asc, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { agencies, ticketMessages, tickets, users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { canSeeMessage, departmentLabel, isStaffRole, isTicketStaff } from "@/lib/tickets";

export const dynamic = "force-dynamic";

async function agencyOwnerOf(ticket: typeof tickets.$inferSelect): Promise<number | null> {
  if (!ticket.agencyId) return null;
  const [agency] = await db.select({ ownerId: agencies.ownerId }).from(agencies).where(eq(agencies.id, ticket.agencyId)).limit(1);
  return agency?.ownerId ?? null;
}

async function canViewTicket(user: NonNullable<Awaited<ReturnType<typeof getSessionUser>>>, ticket: typeof tickets.$inferSelect) {
  if (user.role === "admin" || ticket.userId === user.id) return true;
  if (!ticket.agencyId) return false;
  return (await agencyOwnerOf(ticket)) === user.id;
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
    const ownerId = await agencyOwnerOf(ticket);
    const all = await db.select().from(ticketMessages).where(eq(ticketMessages.ticketId, ticket.id)).orderBy(asc(ticketMessages.createdAt));
    // Internal notes: staff involved in this ticket only (admin sees all).
    const messages = all.filter((m) => canSeeMessage(user, ticket, m, ownerId));
    return NextResponse.json({
      ok: true,
      ticket: { ...ticket, departmentLabel: departmentLabel(ticket.department) },
      messages,
      isStaff: isTicketStaff(user, ticket, ownerId),
    });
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
    isInternal?: boolean;
    department?: string;
    assignedTo?: number | null;
    targetUserId?: number;
    targetUserIds?: number[];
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

    const isInternal = data.isInternal === true;
    // Internal notes are staff-only: the owner may never post one, and a
    // closed ticket only accepts notes from staff (not public replies).
    const ownerId = await agencyOwnerOf(ticket);
    if (isInternal && !isTicketStaff(user, ticket, ownerId)) {
      return NextResponse.json({ ok: false, error: "یادداشت داخلی فقط برای همکاران پشتیبانی قابل ثبت است." }, { status: 403 });
    }
    // Owner/agency replying to a closed ticket reopens it (admin replies
    // keep the current state; internal notes never change it).
    if (ticket.status === "closed" && !isInternal && sender !== "admin") {
      await db.update(tickets).set({ status: "open", closedAt: null, closedBy: null, updatedAt: new Date() }).where(eq(tickets.id, ticket.id));
    }

    await db.insert(ticketMessages).values({
      ticketId: ticket.id, sender, body, authorId: user.id, isInternal,
    });
    if (typeof data.rating === "number" && sender === "user") {
      await db.update(tickets).set({
        rating: Math.min(5, Math.max(1, Math.round(data.rating))),
        status: "closed", closedAt: new Date(), closedBy: user.id, updatedAt: new Date(),
      }).where(eq(tickets.id, ticket.id));
    }
    return NextResponse.json({ ok: true });
  }

  const subject = typeof data.subject === "string" ? data.subject.trim() : "";
  const body = typeof data.body === "string" ? data.body.trim() : "";
  if (subject.length < 3 || subject.length > 240 || body.length < 1 || body.length > 5000) {
    return NextResponse.json({ ok: false, error: "موضوع یا متن تیکت معتبر نیست." }, { status: 400 });
  }

  // Admin creates a ticket on behalf of one or more specific users.
  const targetIds = Array.from(new Set([
    ...(Array.isArray(data.targetUserIds) ? data.targetUserIds : []),
    ...(data.targetUserId ? [data.targetUserId] : []),
  ].filter((n) => Number.isFinite(n) && n > 0)));
  if (targetIds.length > 0) {
    if (!user || user.role !== "admin") {
      return NextResponse.json({ ok: false, error: "فقط مدیر می‌تواند تیکت برای کاربر دیگری بسازد." }, { status: 403 });
    }
    if (targetIds.length > 20) return NextResponse.json({ ok: false, error: "حداکثر ۲۰ کاربر در یک درخواست." }, { status: 400 });
    const rows = await db.select({ id: users.id, name: users.name, phone: users.phone })
      .from(users)
      .where(inArray(users.id, targetIds));
    const byId = new Map(rows.map((r) => [r.id, r]));
    if (rows.length !== targetIds.length) {
      return NextResponse.json({ ok: false, error: "برخی از کاربران پیدا نشدند." }, { status: 404 });
    }
    const assignedTo = typeof data.assignedTo === "number" && data.assignedTo > 0 ? data.assignedTo : null;
    if (assignedTo) {
      const [assignee] = await db.select({ role: users.role }).from(users).where(eq(users.id, assignedTo)).limit(1);
      if (!assignee || !isStaffRole(assignee.role)) {
        return NextResponse.json({ ok: false, error: "کارشناس انتخاب‌شده کارمند سامانه نیست." }, { status: 400 });
      }
    }
    const created: number[] = [];
    for (const id of targetIds) {
      const target = byId.get(id)!;
      const [ticket] = await db.insert(tickets).values({
        userId: target.id,
        userName: target.name,
        userPhone: target.phone,
        category: data.category ?? "support",
        priority: data.priority ?? "normal",
        subject,
        body,
        department: data.department ?? "support",
        assignedTo,
      }).returning({ id: tickets.id });
      await db.insert(ticketMessages).values({ ticketId: ticket.id, sender: "admin", body, authorId: user.id });
      created.push(ticket.id);
    }
    return NextResponse.json({ ok: true, ids: created, id: created[0] }, { status: 201 });
  }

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
      department: "agency",
    }).returning({ id: tickets.id });
    await db.insert(ticketMessages).values({ ticketId: ticket.id, sender: "user", body, authorId: user.id });
    return NextResponse.json({ ok: true, id: ticket.id }, { status: 201 });
  }

  const userName = typeof data.userName === "string" ? data.userName.trim() : user?.name ?? "";
  const userPhone = typeof data.userPhone === "string" ? data.userPhone.trim() : user?.phone ?? "";
  if (!userName || !userPhone || userName.length > 120 || userPhone.length > 32) {
    return NextResponse.json({ ok: false, error: "نام و شماره تماس معتبر وارد کنید." }, { status: 400 });
  }
  const [ticket] = await db.insert(tickets).values({
    userId: user?.id ?? null,
    userName,
    userPhone,
    category: data.category ?? "other",
    priority: data.priority ?? "normal",
    subject,
    body,
  }).returning({ id: tickets.id });
  await db.insert(ticketMessages).values({ ticketId: ticket.id, sender: "user", body, authorId: user?.id ?? null });
  return NextResponse.json({ ok: true, id: ticket.id }, { status: 201 });
}
