import Link from "next/link";
import { db } from "@/db";
import { blogCategories, blogPosts } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { toFa } from "@/lib/format";
import { Badge, Card, EmptyState, PageHeader, TD, TH, Table } from "../_ui";
import BlogCategoryForm from "./BlogCategoryForm";
import BlogRowActions from "./BlogRowActions";

export const dynamic = "force-dynamic";

export default async function BlogAdminPage() {
  const [posts, cats] = await Promise.all([
    db.select({ p: blogPosts, catName: blogCategories.name }).from(blogPosts).leftJoin(blogCategories, eq(blogPosts.categoryId, blogCategories.id)).orderBy(desc(blogPosts.createdAt)),
    db.select().from(blogCategories),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader title="📝 مدیریت بلاگ" subtitle={`${toFa(posts.length)} مقاله در ${toFa(cats.length)} دسته`} action={{ href: "/admin/blog/new", label: "+ مقاله جدید" }} />

      <Card>
        <div className="mb-3 font-bold text-slate-900">دسته‌بندی‌های بلاگ</div>
        <BlogCategoryForm />
        <div className="mt-4 flex flex-wrap gap-2">
          {cats.map((c) => (
            <span key={c.id} className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              {c.name}
            </span>
          ))}
        </div>
      </Card>

      {posts.length === 0 ? <EmptyState title="مقاله‌ای ثبت نشده" icon="📝" /> : (
        <Card>
          <Table
            head={<tr><TH>#</TH><TH>عنوان</TH><TH>دسته</TH><TH>نویسنده</TH><TH>وضعیت</TH><TH>بازدید</TH><TH>عملیات</TH></tr>}
          >
            {posts.map(({ p, catName }) => (
              <tr key={p.id} className="hover:bg-slate-50">
                <TD className="font-num text-slate-500">{toFa(p.id)}</TD>
                <TD>
                  <Link href={`/blog/${p.slug}`} target="_blank" className="line-clamp-1 max-w-[300px] font-bold text-slate-800 hover:text-emerald-700">{p.title}</Link>
                  <div className="mt-1 flex gap-1">
                    {p.isFeatured ? <Badge color="amber">⭐ برجسته</Badge> : null}
                    <Badge color="slate">⏱ {toFa(p.readingMinutes)} د</Badge>
                  </div>
                </TD>
                <TD className="text-slate-600">{catName ?? "—"}</TD>
                <TD className="text-slate-600">{p.authorName}</TD>
                <TD>{p.isPublished ? <Badge color="green">منتشر شده</Badge> : <Badge color="slate">پیش‌نویس</Badge>}</TD>
                <TD className="font-num text-slate-500">{toFa(p.viewsCount)}</TD>
                <TD><BlogRowActions id={p.id} isPublished={p.isPublished} isFeatured={p.isFeatured} slug={p.slug} /></TD>
              </tr>
            ))}
          </Table>
        </Card>
      )}
    </div>
  );
}
