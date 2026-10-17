import { NextResponse } from "next/server";
import { db } from "@/db";
import { discountCodes } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const data = await req.json();
  const payload = { ...data };
  if (payload.expiresAt) payload.expiresAt = new Date(payload.expiresAt);
  try {
    const [row] = await db.insert(discountCodes).values(payload).returning();
    return NextResponse.json({ ok: true, code: row });
  } catch {
    return NextResponse.json({ ok: false, error: "این کد قبلاً ثبت شده" }, { status: 409 });
  }
}
