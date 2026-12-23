import { PageHeader } from "@/components/ui";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { blogCategories, blogPosts } from "@/db/schema";
import { asc, eq } from "drizzle-orm";
import BlogEditor from "../new/BlogEditor";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";

export default async function EditBlogPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [post] = await db.select().from(blogPosts).where(eq(blogPosts.id, Number(id))).limit(1);
  if (!post) notFound();
  const cats = await db.select().from(blogCategories).orderBy(asc(blogCategories.id));

  return (
    <div className="space-y-6">
      <PageHeader title="ویرایش مقاله" icon="Edit2" />
      <BlogEditor
        mode="edit"
        categories={cats.map((c) => ({ id: c.id, name: c.name }))}
        initial={{
          id: post.id, coverAlt: post.coverAlt ?? "", noIndex: post.noIndex,
          slug: post.slug, title: post.title, excerpt: post.excerpt ?? "",
          body: post.body, coverImage: post.coverImage ?? "", ogImage: post.ogImage ?? "",
          authorName: post.authorName, authorAvatar: post.authorAvatar ?? "",
          categoryId: post.categoryId, tags: post.tags ?? [],
          readingMinutes: post.readingMinutes, isPublished: post.isPublished,
          isFeatured: post.isFeatured, canonical: post.canonical ?? "",
          metaTitle: post.metaTitle ?? "", metaDescription: post.metaDescription ?? "",
          metaKeywords: post.metaKeywords ?? "",
        }}
      />
    </div>
  );
}
