import { PageHeader } from "@/components/ui";
import type { Metadata } from "next";
import { db } from "@/db";
import { blogCategories } from "@/db/schema";
import { asc } from "drizzle-orm";
import BlogEditor from "./BlogEditor";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "مقاله جدید", robots: { index: false } };

export default async function NewBlogPostPage() {
  const cats = await db.select().from(blogCategories).orderBy(asc(blogCategories.id));
  return (
    <div className="space-y-6">
      <PageHeader title="مقاله جدید" icon="DocumentText1" subtitle="افزودن مقاله به بلاگ با تنظیمات کامل SEO" />
      <BlogEditor mode="create" editorMode="offline" categories={cats.map((c) => ({ id: c.id, name: c.name }))} />
    </div>
  );
}
