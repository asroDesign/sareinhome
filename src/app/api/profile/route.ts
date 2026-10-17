import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  const data = (await req.json().catch(() => null)) as {
    name?: string; email?: string; bio?: string; avatarUrl?: string;
  } | null;
  if (!data) return NextResponse.json({ ok: false }, { status: 400 });

  const patch: Record<string, unknown> = {};
  if (data.name && data.name.trim().length >= 2) patch.name = data.name.trim();
  if (data.email !== undefined) patch.email = data.email.trim() || null;
  if (data.bio !== undefined) patch.bio = data.bio || null;
  if (data.avatarUrl !== undefined) patch.avatarUrl = data.avatarUrl || null;

  const [row] = await db.update(users).set(patch).where(eq(users.id, user.id)).returning();
  return NextResponse.json({ ok: true, user: row });
}
