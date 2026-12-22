import { NextResponse } from "next/server";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { ticketMessages, tickets, users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { TICKET_DEPARTMENTS, isStaffRole } from "@/lib/tickets";

export const dynamic = "force-dynamic";

/** PATCH /api/admin/tickets/:id — admin-only ticket management. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست." }, { status: 403 });
  }
  const { id } = await params;
  const ticketId = Number(id);
  if (!Number.isFinite(ticketId) || ticketId <= 0) {
    return NextResponse.json({ ok: false, error: "شناسه تیکت نامعتبر است." }, { status: 400 });
  }
  const [ticket] = await db.select().from(tickets).where(eq(tickets.id, ticketId)).limit(1);
  if (!ticket) return NextResponse.json({ ok: false, error: "تیکت پیدا نشد." }, { status: 404 });

  const data = (await req.json().catch(() => null)) as {
    status?: string;
    priority?: string;
    department?: string;
    assignedTo?: number | null;
    category?: string;
  } | null;
  if (!data || typeof data !== "object") return NextResponse.json({ ok: false, error: "درخواست نامعتبر است." }, { status: 400 });

  const update: Record<string, unknown> = { updatedAt: new Date() };

  if (data.status !== undefined) {
    if (data.status !== "open" && data.status !== "closed") {
      return NextResponse.json({ ok: false, error: "وضعیت باید «باز» یا «بسته» باشد." }, { status: 400 });
    }
    update.status = data.status;
    if (data.status === "closed") {
      update.closedAt = new Date();
      update.closedBy = user.id;
    } else {
      update.closedAt = null;
      update.closedBy = null;
    }
  }
  if (data.priority !== undefined) {
    if (!["low", "normal", "high", "urgent"].includes(data.priority)) {
      return NextResponse.json({ ok: false, error: "اولویت نامعتبر است." }, { status: 400 });
    }
    update.priority = data.priority;
  }
  if (data.department !== undefined) {
    if (!TICKET_DEPARTMENTS.some((d) => d.value === data.department)) {
      return NextResponse.json({ ok: false, error: "دپارتمان نامعتبر است." }, { status: 400 });
    }
    update.department = data.department;
  }
  if (data.category !== undefined && typeof data.category === "string" && data.category.trim() && data.category.length <= 32) {
    update.category = data.category.trim();
  }
  if (data.assignedTo !== undefined) {
    if (data.assignedTo !== null) {
      const [assignee] = await db.select({ role: users.role }).from(users).where(eq(users.id, Number(data.assignedTo))).limit(1);
      if (!assignee || !isStaffRole(assignee.role)) {
        return NextResponse.json({ ok: false, error: "کارشناس انتخاب‌شده کارمند سامانه نیست." }, { status: 400 });
      }
    }
    update.assignedTo = data.assignedTo === null ? null : Number(data.assignedTo);
  }

  const [updated] = await db.update(tickets).set(update as never).where(eq(tickets.id, ticketId)).returning();
  return NextResponse.json({ ok: true, ticket: updated });
}

/** GET /api/admin/tickets/:id — full detail incl. ALL internal notes. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست." }, { status: 403 });
  }
  const { id } = await params;
  const ticketId = Number(id);
  if (!Number.isFinite(ticketId) || ticketId <= 0) {
    return NextResponse.json({ ok: false, error: "شناسه تیکت نامعتبر است." }, { status: 400 });
  }
  const [ticket] = await db.select().from(tickets).where(eq(tickets.id, ticketId)).limit(1);
  if (!ticket) return NextResponse.json({ ok: false, error: "تیکت پیدا نشد." }, { status: 404 });
  const messages = await db.select().from(ticketMessages).where(eq(ticketMessages.ticketId, ticketId)).orderBy(ticketMessages.createdAt);
  const [assignee] = ticket.assignedTo
    ? await db.select({ id: users.id, name: users.name, phone: users.phone, role: users.role }).from(users).where(eq(users.id, ticket.assignedTo)).limit(1)
    : [];
  return NextResponse.json({ ok: true, ticket, messages, assignee: assignee ?? null });
}
