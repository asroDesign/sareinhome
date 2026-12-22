import { NextResponse } from "next/server";
import { db } from "@/db";
import { featureDefinitions } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست" }, { status: 403 });

  const data = await req.json();
  if (!data?.key || !data?.label) return NextResponse.json({ ok: false, error: "فیلدها ناقص" }, { status: 400 });
  try {
    const [row] = await db.insert(featureDefinitions).values({
      key: data.key, label: data.label, groupName: data.groupName || "عمومی", icon: data.icon || null,
    }).returning();
    return NextResponse.json({ ok: true, feature: row });
  } catch {
    return NextResponse.json({ ok: false, error: "این key قبلاً استفاده شده" }, { status: 409 });
  }
}
