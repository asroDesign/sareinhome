import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { sendTemplateSms } from "@/lib/sms";
import { db } from "@/db";
import { smsLogs } from "@/db/schema";
import { desc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false }, { status: 403 });

  const data = (await req.json().catch(() => null)) as { key?: string; phone?: string; vars?: Record<string, string | number> } | null;
  if (!data?.key || !data.phone) return NextResponse.json({ ok: false, error: "پارامتر ناقص" }, { status: 400 });

  const result = await sendTemplateSms(data.key, data.phone, data.vars ?? {});
  const [log] = await db.select().from(smsLogs).where(eq(smsLogs.id, result.id)).orderBy(desc(smsLogs.id)).limit(1);
  return NextResponse.json({ ok: result.ok, status: log?.status, log });
}
