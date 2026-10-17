import { NextResponse } from "next/server";
import { db } from "@/db";
import { packages } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const data = await req.json();
  try {
    const [row] = await db.insert(packages).values(data).returning();
    return NextResponse.json({ ok: true, package: row });
  } catch {
    return NextResponse.json({ ok: false, error: "این slug قبلاً استفاده شده" }, { status: 409 });
  }
}
