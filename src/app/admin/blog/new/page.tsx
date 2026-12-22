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
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-base-content">
          <Icon name="DocumentText1" size={26} color="#059669" variant="Bold" />
          مقاله جدید
        </h1>
        <p className="mt-1 text-sm text-base-content/60">افزودن مقاله به بلاگ با تنظیمات کامل SEO</p>
      </div>
      <BlogEditor mode="create" editorMode="offline" categories={cats.map((c) => ({ id: c.id, name: c.name }))} />
    </div>
  );
}
