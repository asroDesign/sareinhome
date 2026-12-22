import { NextResponse } from "next/server";
import { db } from "@/db";
import { properties } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

// PATCH { id, suggestedPrice, suggestedPricePerMeter, manualOverride }
export async function PATCH(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست" }, { status: 403 });

  const data = (await req.json().catch(() => null)) as {
    id?: number;
    suggestedPrice?: number | null;
    suggestedPricePerMeter?: number | null;
    manualOverride?: boolean;
  } | null;
  if (!data?.id) return NextResponse.json({ ok: false, error: "شناسه الزامی است" }, { status: 400 });

  const [row] = await db
    .update(properties)
    .set({
      suggestedPrice: data.suggestedPrice ?? null,
      suggestedPricePerMeter: data.suggestedPricePerMeter ?? null,
      manualPriceOverride: !!data.manualOverride,
    })
    .where(eq(properties.id, data.id))
    .returning();

  return NextResponse.json({ ok: true, property: row });
}
