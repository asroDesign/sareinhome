import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/db";
import { agencies, blogCategories, blogPosts, categories, cities, properties } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { Icon } from "@/components/Icon";
import { toFa } from "@/lib/format";
import { SITE_URL } from "@/lib/constants";
import { propertyHref } from "@/lib/property-url";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "سئو و آنالیز", robots: { index: false } };

export default async function SeoAdminPage() {
  const [
    counts,
    topViewed,
    topBlog,
    missingMeta,
  ] = await Promise.all([
    db.execute<{ properties: number; published: number; blog: number; blogPublished: number; agencies: number; cats: number; blogCats: number; cities: number }>(sql`
      select
        (select count(*)::int from properties) as properties,
        (select count(*)::int from properties where status = 'published') as published,
        (select count(*)::int from blog_posts) as blog,
        (select count(*)::int from blog_posts where is_published = true) as "blogPublished",
        (select count(*)::int from agencies) as agencies,
        (select count(*)::int from categories) as cats,
        (select count(*)::int from blog_categories) as "blogCats",
        (select count(*)::int from cities) as cities
    `).then((r) => r.rows[0]),
    db.select({ id: properties.id, slug: properties.slug, title: properties.title, views: properties.views })
      .from(properties)
      .where(eq(properties.status, "published"))
      .orderBy(desc(properties.views))
      .limit(10),
    db.select({ id: blogPosts.id, slug: blogPosts.slug, title: blogPosts.title, views: blogPosts.viewsCount })
      .from(blogPosts)
      .where(eq(blogPosts.isPublished, true))
      .orderBy(desc(blogPosts.viewsCount))
      .limit(10),
    db.execute<{ propsMissingMeta: number; blogMissingMeta: number }>(sql`
      select
        (select count(*)::int from properties where meta_title is null or meta_description is null) as "propsMissingMeta",
        (select count(*)::int from blog_posts where meta_title is null or meta_description is null) as "blogMissingMeta"
    `).then((r) => r.rows[0]),
  ]);

  void categories; void cities; void agencies; void blogCategories;

  const c = counts ?? { properties: 0, published: 0, blog: 0, blogPublished: 0, agencies: 0, cats: 0, blogCats: 0, cities: 0 };
  const m = missingMeta ?? { propsMissingMeta: 0, blogMissingMeta: 0 };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-base-content">
          <Icon name="SearchNormal1" size={26} color="#059669" variant="Bold" />
          سئو و آنالیز
        </h1>
        <p className="mt-1 text-sm text-base-content/60">وضعیت سئو، محتوا و فایل‌های ساختاری سایت</p>
      </div>

      {/* Content stats */}
      <div className="grid gap-3 md:grid-cols-4">
        <Stat icon="House2" label="آگهی منتشر شده" value={toFa(c.published)} sub={`از ${toFa(c.properties)} کل`} color="from-success to-secondary" />
        <Stat icon="DocumentText" label="مقاله منتشر شده" value={toFa(c.blogPublished)} sub={`از ${toFa(c.blog)} کل`} color="from-info to-primary" />
        <Stat icon="Buildings2" label="آژانس ثبت شده" value={toFa(c.agencies)} color="from-warning to-accent" />
        <Stat icon="Map1" label="شهرهای پوشش داده شده" value={toFa(c.cities)} color="from-info to-primary" />
      </div>

      {/* Sitemap & tools */}
      <div className="grid gap-4 md:grid-cols-2">
        <ToolCard icon="Global" title="Sitemap.xml" desc="فهرست همه صفحات برای موتورهای جستجو" href="/sitemap.xml" color="text-success" />
        <ToolCard icon="Ranking" title="Robots.txt" desc="دستورالعمل خزیدن برای Googlebot و دیگر ربات‌ها" href="/robots.txt" color="text-info" />
        <ToolCard icon="Brodcast" title="Blog RSS Feed" desc="فید RSS مقالات بلاگ برای اشتراک‌گذاری" href="/blog/rss.xml" color="text-warning" />
        <ToolCard icon="ChartSquare" title="Search Console" desc="اتصال به Google Search Console (به‌زودی)" href="#" color="text-base-content/60" disabled />
      </div>

      {/* Missing meta warning */}
      {(m.propsMissingMeta > 0 || m.blogMissingMeta > 0) ? (
        <div className="rounded-2xl border border-warning/30 bg-warning/10 p-4">
          <div className="flex items-center gap-2 font-bold text-warning">
            <Icon name="Warning2" size={16} color="#d97706" variant="Bold" />
            نیازمند بهبود Meta
          </div>
          <div className="mt-2 text-xs text-warning">
            {m.propsMissingMeta > 0 ? <div>• {toFa(m.propsMissingMeta)} آگهی بدون Meta Title یا Description</div> : null}
            {m.blogMissingMeta > 0 ? <div>• {toFa(m.blogMissingMeta)} مقاله بلاگ بدون Meta Title یا Description</div> : null}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-success/30 bg-success/10 p-4 text-xs text-success">
          <span className="inline-flex items-center gap-2"><Icon name="TickCircle" size={16} /> تمام محتواهای منتشر شده دارای Meta کامل هستند</span>
        </div>
      )}

      {/* Top content */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-base-300 bg-base-100 p-5">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-base-content">
            <Icon name="Chart" size={18} color="#059669" variant="Bold" />
            پربازدیدترین آگهی‌ها
          </h2>
          <div className="space-y-1">
            {topViewed.map((p, idx) => (
              <Link key={p.id} href={propertyHref(p.slug)} target="_blank" className="flex items-center justify-between rounded-lg p-2 text-xs hover:bg-base-200/60">
                <div className="flex items-center gap-2">
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-success/10 text-[10px] font-bold text-success font-num">{toFa(idx + 1)}</span>
                  <span className="line-clamp-1 max-w-[240px] font-bold text-base-content">{p.title}</span>
                </div>
                <span className="inline-flex items-center gap-1 rounded-md bg-base-200 px-2 py-0.5 text-[10px] font-bold text-base-content/70 font-num"><Icon name="Eye" size={12} /> {toFa(p.views)}</span>
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-base-300 bg-base-100 p-5">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-base-content">
            <Icon name="DocumentText" size={18} color="#6366f1" variant="Bold" />
            پربازدیدترین مقالات بلاگ
          </h2>
          <div className="space-y-1">
            {topBlog.map((p, idx) => (
              <Link key={p.id} href={`/blog/${p.slug}`} target="_blank" className="flex items-center justify-between rounded-lg p-2 text-xs hover:bg-base-200/60">
                <div className="flex items-center gap-2">
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-info/10 text-[10px] font-bold text-info font-num">{toFa(idx + 1)}</span>
                  <span className="line-clamp-1 max-w-[240px] font-bold text-base-content">{p.title}</span>
                </div>
                <span className="inline-flex items-center gap-1 rounded-md bg-base-200 px-2 py-0.5 text-[10px] font-bold text-base-content/70 font-num"><Icon name="Eye" size={12} /> {toFa(p.views)}</span>
              </Link>
            ))}
            {topBlog.length === 0 ? <div className="p-3 text-center text-xs text-base-content/60">مقاله‌ای هنوز منتشر نشده</div> : null}
          </div>
        </div>
      </div>

      {/* Meta preview */}
      <div className="rounded-2xl border border-base-300 bg-base-100 p-5">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-base-content">
          <Icon name="Global" size={18} color="#059669" variant="Bold" />
          پیش‌نمایش سایت در گوگل
        </h2>
        <div className="rounded-xl border border-base-300 bg-base-200/60 p-4">
          <div className="text-[13px] text-info hover:underline cursor-pointer">املاک‌یاب | سامانه جامع آگهی املاک ایران</div>
          <div className="text-[11px] text-success font-mono">{SITE_URL}</div>
          <div className="mt-1 text-[11px] text-base-content/70 leading-6 line-clamp-2">
            بزرگترین مرجع آگهی خرید، فروش، رهن، اجاره و رزرو روزانه املاک با جستجوی هوشمند و نقشه.
          </div>
        </div>
        <div className="mt-3 text-xs text-base-content/60">
          برای تغییر این متن‌ها به <Link href="/admin/settings" className="font-bold text-success hover:underline">تنظیمات عمومی سایت</Link> بروید.
        </div>
      </div>
    </div>
  );
}

function Stat({ icon, label, value, sub, color }: { icon: Parameters<typeof Icon>[0]["name"]; label: string; value: string; sub?: string; color: string }) {
  return (
    <div className={`rounded-2xl bg-gradient-to-br ${color} p-4 text-white`}>
      <div className="flex items-center justify-between">
        <Icon name={icon} size={22} color="white" variant="Bold" />
        <span className="text-xs opacity-80">{label}</span>
      </div>
      <div className="mt-2 text-2xl font-extrabold font-num">{value}</div>
      {sub ? <div className="text-[10px] opacity-70 font-num">{sub}</div> : null}
    </div>
  );
}

function ToolCard({ icon, title, desc, href, color, disabled }: { icon: Parameters<typeof Icon>[0]["name"]; title: string; desc: string; href: string; color: string; disabled?: boolean }) {
  return (
    <Link href={href} target={disabled ? undefined : "_blank"} className={`flex items-center gap-3 rounded-2xl border border-base-300 bg-base-100 p-4 transition hover:border-success/30 hover:shadow-sm ${disabled ? "cursor-not-allowed opacity-50" : ""}`}>
      <div className={`grid h-11 w-11 place-items-center rounded-xl bg-base-200/60 ${color}`}>
        <Icon name={icon} size={22} color="currentColor" variant="Bold" />
      </div>
      <div className="flex-1">
        <div className="text-sm font-bold text-base-content">{title}</div>
        <div className="text-[11px] text-base-content/60">{desc}</div>
      </div>
      <Icon name="ArrowLeft2" size={16} color="#94a3b8" />
    </Link>
  );
}
