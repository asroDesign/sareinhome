/**
 * The one renderer behind both the public homepage and the builder canvas, so
 * what the admin sees is what gets published. It has no server-only imports.
 */
import { memo } from "react";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { OptimizedImage } from "@/components/OptimizedImage";
import { PropertyCard } from "@/components/PropertyCard";
import { SelectInput, TextInput } from "@/components/forms";
import { formatNumber } from "@/lib/format";
import { propertyHref } from "@/lib/property-url";
import type { HomeData } from "@/lib/page-builder/home-data";
import type { PageDocument, SectionLayout, SectionNode, WidgetNode, WidgetStyle } from "@/lib/page-builder/types";

const stockPhoto = (id: string, width: number) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=78`;
const categoryPhotos = [
  "photo-1600596542815-ffad4c1539a9", "photo-1600607687939-ce8a6c25118c", "photo-1600566753086-00f18fb6b3ea",
  "photo-1600047509807-ba8f99d2cdde", "photo-1600585154340-be6161a56a0c", "photo-1600607687920-4e2a09cf159d",
];

function styleToCss(style: WidgetStyle | undefined): React.CSSProperties {
  const css: React.CSSProperties = {};
  if (!style) return css;
  if (style.background) css.background = style.background;
  if (style.color) css.color = style.color;
  if (style.fontSize) css.fontSize = style.fontSize;
  if (style.fontWeight) css.fontWeight = style.fontWeight;
  if (style.borderRadius) css.borderRadius = style.borderRadius;
  if (style.marginBottom) css.marginBottom = style.marginBottom;
  if (style.paddingTop !== undefined || style.paddingBottom !== undefined || style.paddingX !== undefined) {
    css.padding = `${style.paddingTop ?? 0}px ${style.paddingX ?? 0}px ${style.paddingBottom ?? 0}px`;
  }
  if (style.align) css.justifyItems = style.align === "center" ? "center" : style.align === "end" ? "end" : "start";
  if (style.width === "auto") css.width = "fit-content";
  return css;
}

function SectionHeader({ title, subtitle, action }: { title?: string; subtitle?: string; action?: { href: string; label: string } }) {
  if (!title && !action) return null;
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        {title ? <h2 className="text-xl font-semibold text-base-content md:text-2xl">{title}</h2> : null}
        {subtitle ? <p className="mt-1.5 text-sm text-base-content/65">{subtitle}</p> : null}
      </div>
      {action ? (
        <Link href={action.href} className="inline-flex shrink-0 items-center gap-2 text-xs font-medium text-primary hover:text-primary/80 md:text-sm">
          {action.label}<Icon name="ArrowLeft2" size={15} />
        </Link>
      ) : null}
    </div>
  );
}

function PropertyGrid({ items, limit }: { items: HomeData["latest"]["items"]; limit: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.slice(0, limit).map((p) => <PropertyCard key={p.id} p={p} />)}
    </div>
  );
}

/** Column grid of a section; the builder canvas uses the same geometry. */
export function sectionGrid(layout: SectionLayout): { className: string; style: React.CSSProperties } {
  return {
    className: `grid grid-cols-1 md:grid-cols-[var(--cols)] ${layout.container === "full" ? "w-full" : "mx-auto w-full max-w-7xl"}`,
    style: {
      // Columns only apply from md up; phones always get a single stack.
      ["--cols" as string]: layout.columns.map((c) => `minmax(0,${c}fr)`).join(" "),
      gap: layout.gap ?? 24,
      paddingTop: layout.paddingTop ?? 48,
      paddingBottom: layout.paddingBottom ?? 48,
      paddingInline: layout.paddingX ?? 16,
      background: layout.background || undefined,
      ...(layout.backgroundImage ? { backgroundImage: `url(${JSON.stringify(layout.backgroundImage)})`, backgroundSize: "cover", backgroundPosition: "center" } : {}),
    },
  };
}

export function BlockRenderer({ doc, data }: { doc: PageDocument; data: HomeData }) {
  return (
    <>
      {doc.sections.filter((s) => !s.hidden).map((section, i) => <SectionView key={section.id} section={section} data={data} deferred={i > 0} />)}
    </>
  );
}

function SectionView({ section, data, deferred }: { section: SectionNode; data: HomeData; deferred: boolean }) {
  const grid = sectionGrid(section.layout);
  return (
    // Sections below the first are laid out and painted only near the viewport.
    <section className={`relative overflow-hidden ${deferred ? "[contain-intrinsic-size:auto_600px] [content-visibility:auto]" : ""}`}>
      <div dir={section.layout.direction ?? "rtl"} className={grid.className} style={grid.style}>
        {section.columns.map((col, ci) => (
          <div key={ci} className="min-w-0 space-y-4">
            {col.filter((w) => !w.hidden).map((w) => <WidgetView key={w.id} widget={w} data={data} />)}
          </div>
        ))}
      </div>
    </section>
  );
}

/** Builder-only stand-in for a widget the public page would leave out. */
function Empty({ preview, label }: { preview?: boolean; label: string }) {
  if (!preview) return null;
  return <div className="rounded-box border border-dashed border-base-content/25 bg-base-200 p-6 text-center text-sm text-base-content/70">{label}</div>;
}

export const WidgetView = memo(function WidgetView({ widget, data, preview }: { widget: WidgetNode; data: HomeData; preview?: boolean }) {
  const p = widget.props as Record<string, string | number | boolean>;
  const css = styleToCss(widget.style);
  switch (widget.type) {
    case "heading": {
      const Tag = (p.tag === "h1" || p.tag === "h3" || p.tag === "p" ? p.tag : "h2") as "h1" | "h2" | "h3" | "p";
      return <Tag style={{ ...css, fontSize: widget.style.fontSize ?? 28, fontWeight: widget.style.fontWeight ?? 800 }}>{String(p.text ?? "")}</Tag>;
    }
    case "text":
      return <p style={{ ...css, lineHeight: 2, fontSize: widget.style.fontSize ?? 14 }} className="whitespace-pre-wrap">{String(p.text ?? "")}</p>;
    case "image": {
      if (!p.src) return <Empty preview={preview} label="آدرس تصویر را در تنظیمات وارد کنید." />;
      const img = (
        <div className="relative overflow-hidden rounded-box" style={{ borderRadius: widget.style.borderRadius ?? 16 }}>
          <OptimizedImage src={String(p.src ?? "")} alt={String(p.alt ?? "")} width={1200} height={700} sizes="(max-width: 1024px) 100vw, 1200px" className="h-auto w-full object-cover" />
          {p.caption ? <p className="absolute inset-x-0 bottom-0 bg-neutral/60 px-4 py-2 text-xs text-white">{String(p.caption)}</p> : null}
        </div>
      );
      return p.href ? <Link href={String(p.href)}>{img}</Link> : img;
    }
    case "button": {
      const variant = String(p.variant ?? "primary");
      const cls = variant === "primary" ? "btn btn-primary" : variant === "secondary" ? "btn btn-secondary" : variant === "outline" ? "btn btn-outline" : "btn btn-ghost";
      return <Link href={String(p.href ?? "#")} className={cls} style={css}>{String(p.label ?? "دکمه")}</Link>;
    }
    case "iconBox":
      return (
        <Link href={String(p.href ?? "#")} className="group block rounded-box shadow-md bg-base-100 p-5 transition hover:-translate-y-1 hover:shadow-lg sm:p-6" style={css}>
          <span className="grid h-10 w-10 place-items-center rounded-box bg-primary/10 text-primary"><Icon name={(p.icon as never) ?? "BadgeCheck"} size={19} /></span>
          <span className="mt-4 block text-base font-medium text-base-content">{String(p.title ?? "")}</span>
          <span className="mt-2 block text-sm leading-7 text-base-content/65">{String(p.description ?? "")}</span>
        </Link>
      );
    case "spacer":
      return <div style={{ height: Number(p.height ?? 32) }} />;
    case "divider":
      return <hr style={{ borderStyle: String(p.style ?? "solid") as React.CSSProperties["borderStyle"] }} className="border-base-300" />;
    case "hero":
      return <HeroWidget widget={widget} data={data} />;
    case "searchBox":
      return <SearchBoxWidget widget={widget} data={data} />;
    case "banner": {
      const hasImage = !!p.imageUrl;
      return (
        <div className="grid overflow-hidden rounded-box bg-neutral md:grid-cols-[1.05fr_.95fr]" style={css}>
          <div className="flex flex-col justify-center px-6 py-9 text-white sm:px-10 sm:py-12 lg:px-14">
            {p.title ? <h2 className="text-3xl font-semibold leading-[1.65] sm:text-4xl">{String(p.title)}</h2> : null}
            {p.subtitle ? <p className="mt-3 max-w-lg text-sm leading-8 text-white/75">{String(p.subtitle)}</p> : null}
            <div className="mt-6 flex flex-wrap gap-3">
              {p.buttonLabel ? <Link href={String(p.buttonHref ?? "#")} className="rounded-box bg-base-100 px-5 py-3 text-sm font-medium text-neutral hover:bg-base-200">{String(p.buttonLabel)}</Link> : null}
              {p.secondaryLabel ? <Link href={String(p.secondaryHref ?? "#")} className="btn btn-secondary btn-outline">{String(p.secondaryLabel)}</Link> : null}
            </div>
          </div>
          <div className="relative min-h-64 bg-primary/60 sm:min-h-80 md:min-h-full">
            {hasImage ? <OptimizedImage src={String(p.imageUrl)} alt={String(p.title ?? "")} fill sizes="(max-width: 768px) 100vw, 48vw" loading="lazy" className="object-cover" /> : null}
          </div>
        </div>
      );
    }
    case "statsRow": {
      if (p.showTitle && p.title) return <h2 className="text-xl font-semibold text-base-content md:text-2xl">{String(p.title)}</h2>;
      const rows: [number | string, string][] = [
        [data.stats.properties, "آگهی فعال"], [data.stats.verified, "ملک تأییدشده"], [data.stats.agencies, "آژانس همکار"], [data.stats.featured, "آگهی ویژه"],
      ];
      return (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {rows.map(([v, label]) => (
            <div key={label} className="rounded-box shadow-md bg-base-100 p-5 text-center">
              <p className="text-2xl font-semibold text-primary">{formatNumber(Number(v))}</p>
              <p className="mt-1 text-xs text-base-content/60">{label}</p>
            </div>
          ))}
        </div>
      );
    }
    case "whyUs":
      return (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: "ShieldTick" as never, title: "امنیت و اعتماد", desc: "تأیید هویت و بررسی مدارک قبل از انتشار آگهی." },
            { icon: "Map1" as never, title: "جستجوی هوشمند", desc: "فیلتر روی نقشه، قیمت و امکانات، بدون جستجوی دستی." },
            { icon: "Chart" as never, title: "قیمت‌گذاری دقیق", desc: "تخمین قیمت بر اساس منطقه و مشخصات واقعی ملک." },
            { icon: "Headphone" as never, title: "پشتیبانی واقعی", desc: "پاسخ‌گویی سریع در همه مراحل معامله." },
          ].map((item) => (
            <div key={item.title} className="rounded-box shadow-md bg-base-100 p-5">
              <Icon name={item.icon} size={22} className="text-primary" />
              <h3 className="mt-3 font-medium text-base-content">{item.title}</h3>
              <p className="mt-1 text-xs leading-6 text-base-content/60">{item.desc}</p>
            </div>
          ))}
        </div>
      );
    case "ctaCards":
      return (
        <div>
          <SectionHeader title={p.title ? String(p.title) : undefined} subtitle={p.subtitle ? String(p.subtitle) : undefined} />
          <div className="mt-6 grid gap-3 md:grid-cols-3">
            {[
              { href: "/map", icon: "Map1" as never, title: "جست‌وجو روی نقشه", desc: "ملک‌ها را در محدوده دلخواه خود پیدا کنید." },
              { href: "/tools/price-estimator", icon: "Chart" as never, title: "تخمین قیمت ملک", desc: "قیمت را با توجه به مشخصات و منطقه بررسی کنید." },
              { href: "/tools/commission", icon: "MoneyRecive" as never, title: "محاسبه کمیسیون", desc: "هزینه معامله را پیش از توافق برآورد کنید." },
            ].map((t) => (
              <Link key={t.href} href={t.href} className="group rounded-box shadow-md bg-base-100 p-5 transition hover:-translate-y-1 hover:shadow-lg sm:p-6">
                <span className="grid h-10 w-10 place-items-center rounded-box bg-primary/10 text-primary"><Icon name={t.icon} size={19} /></span>
                <span className="mt-4 block text-base font-medium text-base-content">{t.title}</span>
                <span className="mt-2 block text-sm leading-7 text-base-content/65">{t.desc}</span>
              </Link>
            ))}
          </div>
        </div>
      );
    case "html":
      // Sanitized when the page document is loaded (see lib/page-builder/sanitize).
      return <div style={css} dangerouslySetInnerHTML={{ __html: String(p.html ?? "") }} />;
    case "categoryGrid": {
      const categoryImage = (name: string, index: number) =>
        data.cats.find((c) => c.name === name)?.coverImage ||
        [...data.featured.items, ...data.latest.items].find((x) => x.categoryName === name && x.coverImage)?.coverImage ||
        stockPhoto(categoryPhotos[index % categoryPhotos.length], 720);
      return (
        <div>
          <SectionHeader title={p.title ? String(p.title) : undefined} subtitle={p.subtitle ? String(p.subtitle) : undefined} />
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {data.cats.slice(0, Number(p.limit ?? 6)).map((category, index) => (
              <Link key={category.id} href={`/properties?categorySlug=${category.slug}`} className="group overflow-hidden rounded-box shadow-md bg-base-100 transition hover:-translate-y-1 hover:shadow-lg">
                <div className="relative aspect-[1.13/1] overflow-hidden bg-base-200">
                  <OptimizedImage width={720} height={640} sizes="(max-width: 640px) 50vw, 16vw" src={categoryImage(category.name, index)} alt={`تصویر ${category.name}`} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-neutral/65 via-transparent to-transparent" />
                  <span className="absolute inset-x-3 bottom-3 text-sm font-semibold text-white drop-shadow-sm sm:inset-x-4 sm:bottom-4">{category.name}</span>
                </div>
                <div className="flex items-center justify-between px-3 py-3 sm:px-4">
                  <span className="text-2xs text-base-content/65 sm:text-xs">مشاهده آگهی‌ها</span>
                  <Icon name="ArrowLeft2" size={15} className="text-primary/70" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      );
    }
    case "featuredList": {
      const items = data.featured.items;
      if (!items.length) return <Empty preview={preview} label="آگهی ویژه‌ای برای نمایش وجود ندارد." />;
      return (
        <div>
          <SectionHeader title={p.title ? String(p.title) : undefined} subtitle={p.subtitle ? String(p.subtitle) : undefined} action={p.showAction ? { href: "/properties?featuredOnly=1", label: "دیدن همه منتخب‌ها" } : undefined} />
          <div className="mt-6"><PropertyGrid items={items} limit={Number(p.limit ?? 4)} /></div>
        </div>
      );
    }
    case "latestList": {
      const items = data.latest.items;
      if (!items.length) return <Empty preview={preview} label="آگهی تازه‌ای برای نمایش وجود ندارد." />;
      return (
        <div>
          <SectionHeader title={p.title ? String(p.title) : undefined} subtitle={p.subtitle ? String(p.subtitle) : undefined} action={p.showAction ? { href: "/properties", label: "مشاهده همه آگهی‌ها" } : undefined} />
          <div className="mt-6"><PropertyGrid items={items} limit={Number(p.limit ?? 8)} /></div>
        </div>
      );
    }
    case "blogList": {
      const posts = data.blogRows.slice(0, Number(p.limit ?? 3));
      if (!posts.length) return <Empty preview={preview} label="مقاله منتشرشده‌ای وجود ندارد." />;
      return (
        <div>
          <SectionHeader title={p.title ? String(p.title) : undefined} subtitle={p.subtitle ? String(p.subtitle) : undefined} action={p.showAction ? { href: "/blog", label: "همه مقالات" } : undefined} />
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {posts.map((post) => (
              <Link key={post.id} href={`/blog/${post.slug}`} className="overflow-hidden rounded-box shadow-md bg-base-100 transition hover:-translate-y-1 ">
                {post.coverImage ? <div className="relative aspect-[16/9] bg-base-200"><OptimizedImage src={post.coverImage} alt={post.title} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover" /></div> : null}
                <div className="p-5">
                  <h3 className="line-clamp-2 font-medium text-base-content">{post.title}</h3>
                  {post.excerpt ? <p className="mt-2 line-clamp-2 text-xs leading-6 text-base-content/60">{post.excerpt}</p> : null}
                </div>
              </Link>
            ))}
          </div>
        </div>
      );
    }
    case "faqList": {
      if (!data.faqRows.length) return <Empty preview={preview} label="پرسش متداولی ثبت نشده است." />;
      return (
        <div className="grid gap-8 lg:grid-cols-[.7fr_1.3fr]">
          <div>
            <p className="text-xs font-medium text-primary/70">راهنمای شما</p>
            {p.title ? <h2 className="mt-3 text-2xl font-semibold text-base-content">{String(p.title)}</h2> : null}
            {p.subtitle ? <p className="mt-3 text-sm leading-7 text-base-content/65">{String(p.subtitle)}</p> : null}
            {p.showSupportLink ? <Link href="/support" className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-primary">ارتباط با پشتیبانی <Icon name="ArrowLeft2" size={16} /></Link> : null}
          </div>
          <div className="divide-y divide-base-300 border-y border-base-300">
            {data.faqRows.map((faq) => (
              <details key={faq.id} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-5 text-sm font-medium text-base-content">
                  {faq.question}<span className="text-xl font-normal text-primary/70 transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm leading-8 text-base-content/70">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      );
    }
    default:
      return <div className="rounded-box border border-dashed border-base-300 p-4 text-xs text-base-content/65">ویدجت ناشناخته: {widget.type}</div>;
  }
});

function HeroWidget({ widget, data }: { widget: WidgetNode; data: HomeData }) {
  const p = widget.props as Record<string, string | number | boolean>;
  const heroProperty = data.featured.items[0] ?? data.latest.items[0];
  return (
    <div className="grid items-center gap-9 lg:grid-cols-[.92fr_1.08fr] lg:gap-16">
      <div className="min-w-0 text-right">
        {p.eyebrow ? <p className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-base-100/80 px-4 py-2 text-xs font-medium text-primary shadow-sm"><span className="h-2 w-2 rounded-full bg-primary" />{String(p.eyebrow)}</p> : null}
        {p.title ? <h1 className="mt-6 max-w-2xl text-[2.45rem] font-semibold leading-[1.5] tracking-tight text-base-content sm:text-5xl sm:leading-[1.4] lg:text-[3.65rem]">{String(p.title)}</h1> : null}
        {p.subtitle ? <p className="mt-4 max-w-xl text-sm leading-8 text-base-content/70 sm:text-base">{String(p.subtitle)}</p> : null}
        {p.showStats ? (
          <div className="mt-8 grid max-w-lg grid-cols-3 gap-3 border-t border-base-300 pt-5 sm:gap-8">
            {[[data.stats.properties, "آگهی فعال"], [data.stats.verified, "ملک تأییدشده"], [data.stats.agencies, "آژانس همکار"]].map(([value, label]) => (
              <div key={String(label)}><p className="text-xl font-semibold text-primary sm:text-2xl">{formatNumber(Number(value))}</p><p className="mt-1 text-2xs text-base-content/60 sm:text-xs">{label}</p></div>
            ))}
          </div>
        ) : null}
      </div>
      <div className="relative min-w-0">
        <div className="relative aspect-[1.15/1] overflow-hidden rounded-box bg-base-200 shadow-md sm:aspect-[1.35/1] lg:aspect-[1.03/1]">
          <OptimizedImage src={p.imageUrl ? String(p.imageUrl) : heroProperty?.coverImage || stockPhoto("photo-1600607687939-ce8a6c25118c", 1500)} alt={heroProperty?.title || "خانه‌ای روشن و آرام در میان فضای سبز"} fill sizes="(max-width: 1024px) 100vw, 53vw" preload className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-neutral/75 via-neutral/5 to-black/10" />
          <div className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-4 text-white sm:inset-x-7 sm:bottom-7">
            <div className="min-w-0"><p className="text-xs font-medium text-white/80">پیشنهاد برای شروع</p><p className="mt-1 truncate text-lg font-semibold sm:text-2xl">{heroProperty?.title || "خانه‌ای که به شما نزدیک است"}</p></div>
            <span className="shrink-0 rounded-full border border-white/30 bg-base-100/15 px-3 py-2 text-xs font-medium backdrop-blur-md">{heroProperty?.cityName || "سراسر ایران"}</span>
          </div>
        </div>
      </div>
      {p.showSearch ? (
        <div className="lg:col-span-2">
          <SearchBoxWidget widget={{ ...widget, type: "searchBox", props: { title: "جست‌وجوی ملک و اقامتگاه", subtitle: "مقصد و نوع موردنظرتان را انتخاب کنید." } }} data={data} />
        </div>
      ) : null}
    </div>
  );
}

function SearchBoxWidget({ widget, data }: { widget: WidgetNode; data: HomeData }) {
  const p = widget.props as Record<string, string | number | boolean>;
  return (
    <form action="/properties" method="get" className="card bg-base-100 p-4 shadow-xl sm:p-6 lg:p-7">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-base-content sm:text-lg">{String(p.title ?? "جست‌وجوی ملک و اقامتگاه")}</h2>
          {p.subtitle ? <p className="mt-1 text-xs text-base-content/65">{String(p.subtitle)}</p> : null}
        </div>
        <Link href="/map" className="btn btn-sm gap-1.5"><Icon name="Map1" size={16} /> دیدن روی نقشه</Link>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[.85fr_.95fr_1.5fr_auto] lg:gap-4">
        <fieldset className="fieldset">
          <legend className="fieldset-legend font-medium">نوع معامله</legend>
          <SelectInput name="deal" defaultValue="" className="w-full">
            <option value="">همه معاملات</option>
            <option value="sale">خرید ملک</option>
            <option value="rent">رهن و اجاره</option>
            <option value="mortgage">رهن کامل</option>
            <option value="daily">اقامت روزانه</option>
          </SelectInput>
        </fieldset>
        <fieldset className="fieldset">
          <legend className="fieldset-legend font-medium">دسته‌بندی</legend>
          <SelectInput name="categorySlug" defaultValue="" className="w-full">
            <option value="">همه دسته‌ها</option>
            {data.cats.map((category) => <option key={category.id} value={category.slug}>{category.name}</option>)}
          </SelectInput>
        </fieldset>
        <fieldset className="fieldset">
          <legend className="fieldset-legend font-medium">مقصد یا نام ملک</legend>
          <TextInput name="q" placeholder="مثلاً ویلا در سرعین" className="w-full" />
        </fieldset>
        <button className="btn btn-primary mt-auto gap-2"><Icon name="SearchNormal1" size={18} /> جست‌وجو</button>
      </div>
    </form>
  );
}

