import { NextResponse } from "next/server";
import { db } from "@/db";
import { homeBlocks } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false }, { status: 403 });
  const data = await req.json();
  if (!data?.kind) return NextResponse.json({ ok: false }, { status: 400 });
  const [row] = await db.insert(homeBlocks).values({
    kind: data.kind, title: data.title ?? null, subtitle: data.subtitle ?? null,
    props: data.props ?? {}, sortOrder: data.sortOrder ?? 0, isActive: data.isActive ?? true,
  }).returning();
  return NextResponse.json({ ok: true, block: row });
}
