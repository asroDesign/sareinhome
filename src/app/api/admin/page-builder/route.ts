import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { pageBuilderDocs } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { DEFAULT_HOME_DOC, parseDocument, type PageDocument } from "@/lib/page-builder/types";
import { sanitizePageDocument } from "@/lib/page-builder/sanitize";

export const dynamic = "force-dynamic";

/** Ensure the "home" document exists; returns the row. */
export async function ensureHomeDoc() {
  const [existing] = await db.select().from(pageBuilderDocs).where(eq(pageBuilderDocs.slug, "home")).limit(1);
  if (existing) return existing;
  const [row] = await db.insert(pageBuilderDocs).values({
    slug: "home",
    title: "صفحه اصلی",
    draftDoc: DEFAULT_HOME_DOC as unknown as Record<string, unknown>,
    publishedDoc: DEFAULT_HOME_DOC as unknown as Record<string, unknown>,
  }).returning();
  return row;
}

/** GET draft + published documents for the builder. */
export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست." }, { status: 403 });
  const row = await ensureHomeDoc();
  return NextResponse.json({
    ok: true,
    draft: parseDocument(row.draftDoc),
    published: parseDocument(row.publishedDoc),
    publishedAt: row.publishedAt,
    updatedAt: row.updatedAt,
  });
}

/** PUT — save the working draft (does not go live until published). */
export async function PUT(req: Request) {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست." }, { status: 403 });
  const body = (await req.json().catch(() => null)) as { draft?: PageDocument } | null;
  if (!body?.draft || !Array.isArray(body.draft.sections)) {
    return NextResponse.json({ ok: false, error: "سند نامعتبر است." }, { status: 400 });
  }
  const row = await ensureHomeDoc();
  await db.update(pageBuilderDocs)
    .set({ draftDoc: sanitizePageDocument(body.draft) as unknown as Record<string, unknown>, updatedAt: new Date() })
    .where(eq(pageBuilderDocs.id, row.id));
  return NextResponse.json({ ok: true });
}
