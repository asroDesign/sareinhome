import Link from "next/link";
import { db } from "@/db";
import { blogCategories, blogPosts } from "@/db/schema";
import { asc, eq, sql } from "drizzle-orm";
import { toFa } from "@/lib/format";
import { EmptyState, PageHeader, TD, TH, Table } from "../../_ui";
import BlogCategoryForm from "../BlogCategoryForm";
import { OptimizedImage } from "@/components/OptimizedImage";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";

export default async function BlogCategoriesAdminPage() {
  const rows = await db
    .select({
      id: blogCategories.id,
      name: blogCategories.name,
      slug: blogCategories.slug,
      coverImage: blogCategories.coverImage,
      postCount: sql<number>`(select count(*)::int from ${blogPosts} where ${eq(blogPosts.categoryId, blogCategories.id)})`,
    })
    .from(blogCategories)
    .orderBy(asc(blogCategories.id));

  return (
    <div className="space-y-6">
      <PageHeader
        title="دسته‌بندی‌های بلاگ"
        icon="DocumentText"
        subtitle={`${toFa(rows.length)} دسته`}
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href="/admin/blog" className="btn btn-ghost btn-sm">
          <Icon name="ArrowRight2" size={16} /> بازگشت به مقالات
        </Link>
        <BlogCategoryForm />
      </div>

      {rows.length === 0 ? <EmptyState title="هنوز دسته‌ای ثبت نشده" icon="DocumentText" /> : (
        <Table head={<tr><TH>#</TH><TH>تصویر</TH><TH>نام</TH><TH>Slug</TH><TH>تعداد مقاله</TH></tr>}>
          {rows.map((c) => (
            <tr key={c.id} className="hover:bg-base-200/60">
              <TD className="font-num text-base-content/60">{toFa(c.id)}</TD>
              <TD>
                {c.coverImage ? (
                  <OptimizedImage src={c.coverImage} alt={`تصویر ${c.name}`} width={64} height={48} sizes="64px" className="h-12 w-16 rounded-field object-cover" />
                ) : <span className="text-xs text-base-content/65">—</span>}
              </TD>
              <TD className="font-medium text-base-content">{c.name}</TD>
              <TD className="font-mono text-xs text-base-content/60">{c.slug}</TD>
              <TD className="font-num text-base-content/70">{toFa(c.postCount)}</TD>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}
