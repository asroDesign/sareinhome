import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { blogCategories, blogPosts } from "@/db/schema";
import { and, desc, eq, ne, sql } from "drizzle-orm";
import { SITE_URL } from "@/lib/constants";
import { toFa } from "@/lib/format";
import { ShareBar } from "@/components/PropertyExtras";

export const dynamic = "force-dynamic";

async function getPost(slug: string) {
  const rows = await db
    .select({ post: blogPosts, category: blogCategories })
    .from(blogPosts)
    .leftJoin(blogCategories, eq(blogPosts.categoryId, blogCategories.id))
    .where(eq(blogPosts.slug, slug))
    .limit(1);
  return rows[0] ?? null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const row = await getPost(slug);
  if (!row) return { title: "مقاله یافت نشد" };
  const p = row.post;
  const description = p.metaDescription ?? p.excerpt ?? p.body.slice(0, 155);
  const canonical = p.canonical ?? `${SITE_URL}/blog/${p.slug}`;
  const images = [p.ogImage ?? p.coverImage].filter(Boolean) as string[];
  return {
    title: p.metaTitle ?? p.title,
    description,
    keywords: p.metaKeywords ?? undefined,
    alternates: { canonical },
    openGraph: {
      type: "article",
      title: p.title,
      description,
      images,
      publishedTime: p.publishedAt?.toISOString(),
      modifiedTime: p.updatedAt?.toISOString(),
      authors: [p.authorName],
      tags: p.tags,
    },
    twitter: { card: "summary_large_image", title: p.title, description, images },
  };
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const row = await getPost(slug);
  if (!row) notFound();
  const p = row.post;
  const category = row.category;

  // Increment views
  await db.update(blogPosts).set({ viewsCount: sql`${blogPosts.viewsCount} + 1` }).where(eq(blogPosts.id, p.id));

  // Related posts
  const related = await db
    .select()
    .from(blogPosts)
    .where(and(
      eq(blogPosts.isPublished, true),
      ne(blogPosts.id, p.id),
      p.categoryId ? eq(blogPosts.categoryId, p.categoryId) : eq(blogPosts.isPublished, true)
    ))
    .orderBy(desc(blogPosts.publishedAt))
    .limit(3);

  const url = `${SITE_URL}/blog/${p.slug}`;

  // Full JSON-LD Article schema
  const articleLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    headline: p.title,
    description: p.metaDescription ?? p.excerpt,
    image: [p.coverImage].filter(Boolean),
    author: { "@type": "Person", name: p.authorName },
    publisher: {
      "@type": "Organization",
      name: "املاک‌یاب",
      logo: { "@type": "ImageObject", url: `${SITE_URL}/logo.png` },
    },
    datePublished: p.publishedAt,
    dateModified: p.updatedAt,
    keywords: p.tags?.join(", "),
    articleSection: category?.name,
    wordCount: p.body.split(/\s+/).length,
    inLanguage: "fa-IR",
  };

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "خانه", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "بلاگ", item: `${SITE_URL}/blog` },
      category ? { "@type": "ListItem", position: 3, name: category.name, item: `${SITE_URL}/blog?cat=${category.slug}` } : null,
      { "@type": "ListItem", position: category ? 4 : 3, name: p.title, item: url },
    ].filter(Boolean),
  };

  // Simple markdown-like rendering: convert ##/### headings + paragraphs
  const renderedBody = renderBody(p.body);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([articleLd, breadcrumbLd]) }} />

      {/* Hero cover */}
      <section className="relative bg-slate-900">
        {p.coverImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.coverImage} alt={p.title} className="h-[380px] w-full object-cover opacity-60" />
        ) : <div className="h-[280px] bg-gradient-to-br from-emerald-800 to-teal-900"></div>}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/60 to-transparent"></div>
        <div className="absolute inset-0 flex flex-col justify-end">
          <div className="mx-auto w-full max-w-4xl px-4 pb-10">
            <nav className="mb-4 text-[11px] text-white/70">
              <Link href="/" className="hover:text-white">خانه</Link>
              <span className="mx-2">/</span>
              <Link href="/blog" className="hover:text-white">بلاگ</Link>
              {category ? (
                <>
                  <span className="mx-2">/</span>
                  <Link href={`/blog?cat=${category.slug}`} className="hover:text-white">{category.name}</Link>
                </>
              ) : null}
            </nav>
            <h1 className="text-2xl font-extrabold leading-relaxed text-white md:text-4xl">{p.title}</h1>
            {p.excerpt ? <p className="mt-3 max-w-3xl text-sm leading-8 text-white/85">{p.excerpt}</p> : null}
            <div className="mt-4 flex flex-wrap items-center gap-4 text-[11px] text-white/70">
              <span className="flex items-center gap-1"><span className="grid h-8 w-8 place-items-center rounded-full bg-emerald-500 text-xs font-bold text-white">{p.authorName[0]}</span> نویسنده: {p.authorName}</span>
              <span>⏱ {toFa(p.readingMinutes)} دقیقه مطالعه</span>
              <span>👁 {toFa(p.viewsCount + 1)} بازدید</span>
              {p.publishedAt ? <span>📅 {new Date(p.publishedAt).toLocaleDateString("fa-IR")}</span> : null}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 lg:grid-cols-[1fr_320px]">
        <article className="rounded-3xl border border-slate-200 bg-white p-8">
          {/* Tags */}
          {p.tags && p.tags.length > 0 ? (
            <div className="mb-6 flex flex-wrap gap-2">
              {p.tags.map((t) => (
                <span key={t} className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">#{t}</span>
              ))}
            </div>
          ) : null}

          <div className="prose-content" dangerouslySetInnerHTML={{ __html: renderedBody }} />
        </article>

        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <ShareBar url={url} title={p.title} />

          {related.length > 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="mb-3 font-bold text-slate-900">مقالات مرتبط</div>
              <div className="space-y-3">
                {related.map((r) => (
                  <Link key={r.id} href={`/blog/${r.slug}`} className="flex items-center gap-3 rounded-xl border border-slate-100 p-2 hover:bg-slate-50">
                    {r.coverImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.coverImage} alt="" className="h-14 w-14 rounded-lg object-cover" />
                    ) : null}
                    <div className="min-w-0 flex-1">
                      <div className="line-clamp-2 text-xs font-bold text-slate-800">{r.title}</div>
                      <div className="mt-1 text-[10px] text-slate-500">⏱ {toFa(r.readingMinutes)} دقیقه</div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
        </aside>
      </div>
    </>
  );
}

function renderBody(body: string): string {
  const escape = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
  return body
    .split(/\n\n+/)
    .map((block) => {
      const t = block.trim();
      if (t.startsWith("### ")) return `<h3 class="mt-8 text-lg font-extrabold text-slate-900">${escape(t.slice(4))}</h3>`;
      if (t.startsWith("## ")) return `<h2 class="mt-10 text-xl font-extrabold text-slate-900">${escape(t.slice(3))}</h2>`;
      return `<p class="mt-4 text-sm leading-9 text-slate-700">${escape(t).replace(/\n/g, "<br>")}</p>`;
    })
    .join("\n");
}
