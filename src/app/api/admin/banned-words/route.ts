import { NextResponse } from "next/server";
import { db } from "@/db";
import { bannedWords } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست" }, { status: 403 });

  const rows = await db.select().from(bannedWords).orderBy(bannedWords.id);
  return NextResponse.json({ ok: true, words: rows });
}

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست" }, { status: 403 });

  const data = (await req.json().catch(() => null)) as { word?: string; scope?: string } | null;
  if (!data?.word?.trim()) return NextResponse.json({ ok: false, error: "کلمه لازم است" }, { status: 400 });
  try {
    const [row] = await db.insert(bannedWords).values({ word: data.word.trim(), scope: data.scope ?? "all" }).returning();
    return NextResponse.json({ ok: true, word: row });
  } catch {
    return NextResponse.json({ ok: false, error: "این کلمه قبلاً ثبت شده است" }, { status: 409 });
  }
}

export async function DELETE(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست" }, { status: 403 });

  const url = new URL(req.url);
  const id = Number(url.searchParams.get("id") ?? 0);
  if (!id) return NextResponse.json({ ok: false }, { status: 400 });
  await db.delete(bannedWords).where(eq(bannedWords.id, id));
  return NextResponse.json({ ok: true });
}
