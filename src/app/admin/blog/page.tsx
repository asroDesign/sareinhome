import Link from "next/link";
import { db } from "@/db";
import { blogCategories, blogPosts } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { toFa } from "@/lib/format";
import { Badge, EmptyState, PageHeader, TD, TH, Table } from "../_ui";
import BlogRowActions from "./BlogRowActions";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";

export default async function BlogAdminPage() {
  const [posts, cats] = await Promise.all([
    db.select({ p: blogPosts, catName: blogCategories.name }).from(blogPosts).leftJoin(blogCategories, eq(blogPosts.categoryId, blogCategories.id)).orderBy(desc(blogPosts.createdAt)),
    db.select().from(blogCategories),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader title="مدیریت بلاگ" icon="DocumentText" subtitle={`${toFa(posts.length)} مقاله در ${toFa(cats.length)} دسته`} action={{ href: "/admin/blog/new", label: "مقاله جدید" }} />

      <div className="flex justify-end">
        <Link href="/admin/blog/categories" className="btn btn-secondary btn-outline btn-sm">
          <Icon name="Category2" size={15} /> دسته‌بندی‌های بلاگ ({toFa(cats.length)})
        </Link>
      </div>

      {posts.length === 0 ? <EmptyState title="مقاله‌ای ثبت نشده" icon="DocumentText" /> : (
        <Table
            head={<tr><TH>#</TH><TH>عنوان</TH><TH>دسته</TH><TH>نویسنده</TH><TH>وضعیت</TH><TH>بازدید</TH><TH>عملیات</TH></tr>}
          >
            {posts.map(({ p, catName }) => (
              <tr key={p.id} className="hover:bg-base-200/60">
                <TD className="font-num text-base-content/60">{toFa(p.id)}</TD>
                <TD>
                  <Link href={`/blog/${p.slug}`} target="_blank" className="line-clamp-1 max-w-[300px] font-medium text-base-content hover:text-primary">{p.title}</Link>
                  <div className="mt-1 flex gap-1">
                    {p.isFeatured ? <Badge color="amber"><Icon name="Star1" size={12} /> برجسته</Badge> : null}
                    <Badge color="slate"><Icon name="Clock" size={12} /> {toFa(p.readingMinutes)} د</Badge>
                  </div>
                </TD>
                <TD className="text-base-content/70">{catName ?? "—"}</TD>
                <TD className="text-base-content/70">{p.authorName}</TD>
                <TD>{p.isPublished ? <Badge color="green">منتشر شده</Badge> : <Badge color="slate">پیش‌نویس</Badge>}</TD>
                <TD className="font-num text-base-content/60">{toFa(p.viewsCount)}</TD>
                <TD><BlogRowActions id={p.id} isPublished={p.isPublished} isFeatured={p.isFeatured} slug={p.slug} /></TD>
              </tr>
            ))}
          </Table>
      )}
    </div>
  );
}
