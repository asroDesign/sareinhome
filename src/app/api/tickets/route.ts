import { NextResponse } from "next/server";
import { db } from "@/db";
import { ticketMessages, tickets } from "@/db/schema";
import { asc, desc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  if (id) {
    const [t] = await db.select().from(tickets).where(eq(tickets.id, Number(id))).limit(1);
    if (!t) return NextResponse.json({ ok: false, error: "پیدا نشد" }, { status: 404 });
    const msgs = await db.select().from(ticketMessages).where(eq(ticketMessages.ticketId, t.id)).orderBy(asc(ticketMessages.createdAt));
    return NextResponse.json({ ok: true, ticket: t, messages: msgs });
  }
  const list = await db.select().from(tickets).orderBy(desc(tickets.createdAt)).limit(50);
  return NextResponse.json({ ok: true, tickets: list });
}

export async function POST(req: Request) {
  const data = (await req.json().catch(() => null)) as {
    ticketId?: number;
    userName?: string;
    userPhone?: string;
    category?: string;
    priority?: string;
    subject?: string;
    body?: string;
    sender?: "user" | "admin";
    rating?: number;
  } | null;
  if (!data) return NextResponse.json({ ok: false }, { status: 400 });

  // Add message to existing ticket
  if (data.ticketId) {
    if (!data.body) return NextResponse.json({ ok: false, error: "متن لازم است" }, { status: 400 });
    await db.insert(ticketMessages).values({
      ticketId: data.ticketId,
      sender: data.sender ?? "user",
      body: data.body,
    });
    if (typeof data.rating === "number") {
      await db.update(tickets).set({ rating: data.rating, status: "closed" }).where(eq(tickets.id, data.ticketId));
    }
    return NextResponse.json({ ok: true });
  }

  // Create new ticket
  if (!data.userName || !data.userPhone || !data.subject || !data.body) {
    return NextResponse.json({ ok: false, error: "اطلاعات ناقص" }, { status: 400 });
  }
  const [row] = await db
    .insert(tickets)
    .values({
      userName: data.userName,
      userPhone: data.userPhone,
      category: data.category ?? "other",
      priority: data.priority ?? "normal",
      subject: data.subject,
      body: data.body,
    })
    .returning();
  await db.insert(ticketMessages).values({ ticketId: row.id, sender: "user", body: data.body });
  await db.insert(ticketMessages).values({
    ticketId: row.id,
    sender: "admin",
    body: "درخواست شما دریافت شد. کارشناسان ما در اسرع وقت پاسخ می‌دهند.",
  });
  return NextResponse.json({ ok: true, id: row.id });
}
