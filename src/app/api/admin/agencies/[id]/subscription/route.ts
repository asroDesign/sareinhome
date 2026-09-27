import { NextResponse } from "next/server";
import { db } from "@/db";
import { agencies } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false }, { status: 403 });

  const { id } = await params;
  const data = (await req.json().catch(() => null)) as {
    subscriptionActive?: boolean;
    subscriptionExpiresAt?: string | null;
    subscriptionPackageId?: number | null;
  } | null;
  if (!data) return NextResponse.json({ ok: false }, { status: 400 });

  const patch: Record<string, unknown> = {};
  if (typeof data.subscriptionActive === "boolean") patch.subscriptionActive = data.subscriptionActive;
  if (data.subscriptionExpiresAt !== undefined) patch.subscriptionExpiresAt = data.subscriptionExpiresAt ? new Date(data.subscriptionExpiresAt) : null;
  if (data.subscriptionPackageId !== undefined) patch.subscriptionPackageId = data.subscriptionPackageId;

  const [row] = await db.update(agencies).set(patch).where(eq(agencies.id, Number(id))).returning();
  return NextResponse.json({ ok: true, agency: row });
}
