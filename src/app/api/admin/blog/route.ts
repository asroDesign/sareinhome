import { NextResponse } from "next/server";
import { db } from "@/db";
import { blogPosts } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false }, { status: 403 });

  const data = (await req.json().catch(() => null)) as Partial<typeof blogPosts.$inferInsert> | null;
  if (!data?.title || !data.slug || !data.body) {
    return NextResponse.json({ ok: false, error: "عنوان، slug و متن الزامی است" }, { status: 400 });
  }
  try {
    const [row] = await db.insert(blogPosts).values({
      title: data.title, slug: data.slug, body: data.body,
      excerpt: data.excerpt ?? null,
      coverImage: data.coverImage ?? null, ogImage: data.ogImage ?? null,
      authorName: data.authorName ?? "تیم املاک‌یاب",
      authorAvatar: data.authorAvatar ?? null,
      categoryId: data.categoryId ?? null,
      tags: data.tags ?? [],
      readingMinutes: data.readingMinutes ?? 4,
      isPublished: data.isPublished ?? true,
      isFeatured: data.isFeatured ?? false,
      canonical: data.canonical ?? null,
      metaTitle: data.metaTitle ?? null,
      metaDescription: data.metaDescription ?? null,
      metaKeywords: data.metaKeywords ?? null,
    }).returning();
    return NextResponse.json({ ok: true, post: row });
  } catch {
    return NextResponse.json({ ok: false, error: "این slug قبلاً استفاده شده" }, { status: 409 });
  }
}
