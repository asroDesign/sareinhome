import { NextResponse } from "next/server";
import { db } from "@/db";
import { reports } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست" }, { status: 403 });

  const { id } = await params;
  if (!Number.isSafeInteger(Number(id))) return NextResponse.json({ ok: false, error: "شناسه نامعتبر است." }, { status: 400 });
  const data = (await req.json().catch(() => null)) as { status?: unknown } | null;
  // Only the moderation status may change — never mass-assign the request body.
  if (data?.status !== "open" && data?.status !== "resolved") {
    return NextResponse.json({ ok: false, error: "وضعیت گزارش نامعتبر است." }, { status: 400 });
  }
  const [row] = await db.update(reports).set({ status: data.status }).where(eq(reports.id, Number(id))).returning();
  if (!row) return NextResponse.json({ ok: false, error: "گزارش پیدا نشد." }, { status: 404 });
  return NextResponse.json({ ok: true, report: row });
}
