import { NextResponse } from "next/server";
import { db } from "@/db";
import { reports } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const data = (await req.json().catch(() => null)) as {
    propertyId?: number;
    reason?: string;
    description?: string;
  } | null;
  if (!data?.propertyId || !data.reason) {
    return NextResponse.json({ ok: false, error: "اطلاعات ناقص" }, { status: 400 });
  }
  const [row] = await db
    .insert(reports)
    .values({
      propertyId: data.propertyId,
      reason: data.reason,
      description: data.description ?? null,
    })
    .returning();
  return NextResponse.json({ ok: true, id: row.id });
}
