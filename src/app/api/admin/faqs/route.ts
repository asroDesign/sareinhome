import { NextResponse } from "next/server";
import { db } from "@/db";
import { faqs } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false }, { status: 403 });
  const data = await req.json();
  if (!data?.question || !data?.answer) return NextResponse.json({ ok: false }, { status: 400 });
  const [row] = await db.insert(faqs).values({
    question: data.question, answer: data.answer, sortOrder: data.sortOrder ?? 0,
  }).returning();
  return NextResponse.json({ ok: true, faq: row });
}
