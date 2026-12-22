import Link from "next/link";
import type { Metadata } from "next";
import { db } from "@/db";
import { blogCategories, blogPosts } from "@/db/schema";
import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { toFa } from "@/lib/format";
import { OptimizedImage } from "@/components/OptimizedImage";
import { getSiteUrl } from "@/lib/site-url";
import { Icon } from "@/components/Icon";
import { TextInput } from "@/components/forms";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
 const SITE_URL = await getSiteUrl();
 return {
  title: "بلاگ املاک‌یاب — راهنما، اخبار و مقالات تخصصی املاک",
  description: "مقالات کاربردی درباره خرید، فروش، اجاره، سرمایه‌گذاری، حقوق و دکوراسیون املاک — به‌روزترین محتوای بازار مسکن ایران.",
  alternates: { canonical: `${SITE_URL}/blog` },
  openGraph: { title: "بلاگ املاک‌یاب", description: "راهنمای جامع بازار املاک ایران" },
};
}

export default async function BlogIndex({ searchParams }: { searchParams: Promise<{ q?: string; cat?: string; page?: string }> }) {
  const SITE_URL = await getSiteUrl();
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? 1));
  const perPage = 9;

  const wheres: SQL[] = [eq(blogPosts.isPublished, true)];
  if (sp.q) wheres.push(or(ilike(blogPosts.title, `%${sp.q}%`), ilike(blogPosts.excerpt, `%${sp.q}%`))!);

  let categoryFilterId: number | null = null;
  if (sp.cat) {
    const [c] = await db.select().from(blogCategories).where(eq(blogCategories.slug, sp.cat)).limit(1);
    if (c) { categoryFilterId = c.id; wheres.push(eq(blogPosts.categoryId, c.id)); }
  }

  const [featured, all, cats] = await Promise.all([
    db.select().from(blogPosts).where(and(eq(blogPosts.isPublished, true), eq(blogPosts.isFeatured, true))).orderBy(desc(blogPosts.publishedAt)).limit(2),
    db.select().from(blogPosts).where(and(...wheres)).orderBy(desc(blogPosts.publishedAt)).limit(perPage).offset((page - 1) * perPage),
    db.select({ id: blogCategories.id, name: blogCategories.name, slug: blogCategories.slug, coverImage: blogCategories.coverImage, count: sql<number>`(select count(*)::int from blog_posts where category_id = ${blogCategories.id} and is_published = true)` }).from(blogCategories),
  ]);

  const [totalRow] = await db.execute<{ c: number }>(sql`select count(*)::int as c from blog_posts where is_published = true ${categoryFilterId ? sql`and category_id = ${categoryFilterId}` : sql``}`).then((r) => r.rows);
  const totalPages = Math.ceil((totalRow?.c ?? 0) / perPage);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: "بلاگ املاک‌یاب",
    url: `${SITE_URL}/blog`,
    blogPost: all.map((p) => ({
      "@type": "BlogPosting",
      headline: p.title,
      url: `${SITE_URL}/blog/${p.slug}`,
      datePublished: p.publishedAt,
      author: { "@type": "Person", name: p.authorName },
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* Hero */}
      <section className="border-b border-base-300 bg-gradient-to-bl bg-neutral bg-neutral bg-neutral py-14 text-white">
        <div className="mx-auto max-w-5xl px-4 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-medium backdrop-blur">
            <Icon name="DocumentText" size={14} /> بلاگ املاک‌یاب
          </div>
          <h1 className="mt-4 text-3xl font-extrabold md:text-5xl">راهنمای جامع بازار املاک</h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-8 text-white/75">
            مقالات کاربردی برای خریداران، فروشندگان، سرمایه‌گذاران و علاقه‌مندان به بازار مسکن ایران.
          </p>
          <form action="/blog" method="get" className="mx-auto mt-6 flex max-w-lg items-center gap-2 rounded-2xl bg-base-100 p-2 shadow-lg">
            <TextInput name="q" defaultValue={sp.q ?? ""} placeholder="جستجو در مقالات..." className="flex-1 border-0 bg-transparent outline-none" />
            <button aria-label="جستجو" className="btn btn-primary btn-sm"><Icon name="SearchNormal1" size={17} /></button>
          </form>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10">
        {/* Categories */}
        <div className="mb-8 flex flex-wrap gap-2">
          <Link href="/blog" className={`rounded-full px-4 py-2 text-xs font-bold transition ${!sp.cat ? "bg-success text-white" : "border border-base-300 bg-base-100 text-base-content hover:bg-base-200/60"}`}>
            همه ({toFa(cats.reduce((s, c) => s + c.count, 0))})
          </Link>
          {cats.map((c) => (
            <Link key={c.id} href={`/blog?cat=${c.slug}`} className={`rounded-full px-4 py-2 text-xs font-bold transition ${sp.cat === c.slug ? "bg-success text-white" : "border border-base-300 bg-base-100 text-base-content hover:bg-base-200/60"}`}>
              {c.coverImage ? <OptimizedImage src={c.coverImage} alt="" width={24} height={24} sizes="24px" className="ml-1 inline-block h-6 w-6 rounded-full object-cover align-middle" /> : null}{c.name} ({toFa(c.count)})
            </Link>
          ))}
        </div>

        {/* Featured */}
        {!sp.cat && !sp.q && featured.length > 0 ? (
          <div className="mb-10 grid gap-4 md:grid-cols-2">
            {featured.map((p) => (
              <Link key={p.id} href={`/blog/${p.slug}`} className="card-hover group relative overflow-hidden rounded-3xl bg-neutral text-white">
                {p.coverImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.coverImage} alt={p.title} className="absolute inset-0 h-full w-full object-cover opacity-60 transition group-hover:scale-105 group-hover:opacity-80" />
                ) : null}
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent"></div>
                <div className="relative z-10 flex min-h-[280px] flex-col justify-end p-6">
                  <div className="inline-flex items-center gap-1 rounded-full bg-success px-3 py-1 text-[10px] font-bold uppercase tracking-wider"><Icon name="Star1" size={12} /> برجسته</div>
                  <h3 className="mt-3 text-xl font-extrabold leading-relaxed md:text-2xl">{p.title}</h3>
                  <p className="mt-2 line-clamp-2 text-xs text-white/85">{p.excerpt}</p>
                  <div className="mt-4 flex items-center gap-3 text-[11px] text-white/70">
                    <span className="inline-flex items-center gap-1"><Icon name="User" size={13} /> {p.authorName}</span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1"><Icon name="Clock" size={13} /> {toFa(p.readingMinutes)} دقیقه مطالعه</span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1"><Icon name="Eye" size={13} /> {toFa(p.viewsCount)}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : null}

        {/* Posts grid */}
        {all.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-base-300 bg-base-100 p-12 text-center">
            <div className="text-base-content/65"><Icon name="Inbox" size={42} /></div>
            <div className="mt-3 font-bold text-base-content">مقاله‌ای یافت نشد.</div>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {all.map((p) => (
              <Link key={p.id} href={`/blog/${p.slug}`} className="card-hover group overflow-hidden rounded-2xl border border-base-300 bg-base-100">
                {p.coverImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.coverImage} alt={p.title} className="aspect-video w-full object-cover transition group-hover:scale-105" />
                ) : (
                  <div className="grid aspect-video place-items-center bg-base-200 text-base-content/60"><Icon name="DocumentText" size={38} /></div>
                )}
                <div className="p-5">
                  {p.tags && p.tags.length > 0 ? (
                    <div className="mb-2 flex flex-wrap gap-1">
                      {p.tags.slice(0, 2).map((t) => (
                        <span key={t} className="rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-bold text-success">#{t}</span>
                      ))}
                    </div>
                  ) : null}
                  <h3 className="line-clamp-2 min-h-[3rem] font-bold leading-7 text-base-content group-hover:text-success">{p.title}</h3>
                  <p className="mt-2 line-clamp-2 text-xs leading-6 text-base-content/60">{p.excerpt}</p>
                  <div className="mt-4 flex items-center justify-between border-t border-base-300 pt-3 text-[11px] text-base-content/60">
                    <span className="inline-flex items-center gap-1"><Icon name="User" size={13} /> {p.authorName}</span>
                    <span className="inline-flex items-center gap-1"><Icon name="Clock" size={13} /> {toFa(p.readingMinutes)} دقیقه</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {totalPages > 1 ? (
          <div className="mt-8 flex justify-center gap-1">
            {Array.from({ length: Math.min(10, totalPages) }, (_, i) => i + 1).map((n) => (
              <Link
                key={n}
                href={`/blog?${new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), ...(sp.cat ? { cat: sp.cat } : {}), page: String(n) })}`}
                className={`grid h-9 min-w-9 place-items-center rounded-lg px-3 text-sm font-semibold ${n === page ? "bg-success text-white" : "border border-base-300 bg-base-100 text-base-content"}`}
              >
                {toFa(n)}
              </Link>
            ))}
          </div>
        ) : null}
      </div>
    </>
  );
}
