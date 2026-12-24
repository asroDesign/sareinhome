import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { pageBuilderDocs } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { HOME_DATA_TAG, HOME_DOC_TAG } from "@/lib/page-builder/home-data";
import { parseDocument } from "@/lib/page-builder/types";
import { sanitizePageDocument } from "@/lib/page-builder/sanitize";

export const dynamic = "force-dynamic";

/** POST — publish the current draft to the public site. */
export async function POST() {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست." }, { status: 403 });
  const [row] = await db.select().from(pageBuilderDocs).where(eq(pageBuilderDocs.slug, "home")).limit(1);
  if (!row) return NextResponse.json({ ok: false, error: "سندی برای انتشار وجود ندارد." }, { status: 404 });
  const published = sanitizePageDocument(parseDocument(row.draftDoc));
  const [updated] = await db.update(pageBuilderDocs)
    .set({ publishedDoc: published as unknown as Record<string, unknown>, publishedAt: new Date(), updatedAt: new Date() })
    .where(eq(pageBuilderDocs.id, row.id))
    .returning({ publishedAt: pageBuilderDocs.publishedAt });
  // Visitors get the new page on their next request, not after the cache expires.
  revalidateTag(HOME_DOC_TAG, { expire: 0 });
  revalidateTag(HOME_DATA_TAG, { expire: 0 });
  return NextResponse.json({ ok: true, publishedAt: updated.publishedAt });
}
