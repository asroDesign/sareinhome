"use client";

import Link from "next/link";
import { Icon } from "@/components/Icon";
import { OptimizedImage } from "@/components/OptimizedImage";
import { PropertyCard } from "@/components/PropertyCard";
import { SelectInput, TextInput } from "@/components/forms";
import { formatNumber } from "@/lib/format";
import type { PageDocument, SectionNode, WidgetNode, WidgetStyle } from "@/lib/page-builder/types";

export type PreviewData = any;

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
  return css;
}

function SectionHeader({ title, subtitle, action }: { title?: string; subtitle?: string; action?: { href: string; label: string } }) {
  if (!title && !action) return null;
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        {title ? <h2 className="text-xl font-extrabold text-base-content md:text-2xl">{title}</h2> : null}
        {subtitle ? <p className="mt-1.5 text-sm text-base-content/65">{subtitle}</p> : null}
      </div>
      {action ? <span className="inline-flex shrink-0 items-center gap-2 text-xs font-bold text-primary md:text-sm">{action.label}<Icon name="ArrowLeft2" size={15} /></span> : null}
    </div>
  );
}

export function PreviewRenderer({ doc, data }: { doc: PageDocument; data: PreviewData | null }) {
  return <>{doc.sections.filter((s) => !s.hidden).map((section) => <SectionView key={section.id} section={section} data={data} />)}</>;
}

function SectionView({ section, data }: { section: SectionNode; data: PreviewData | null }) {
  const l = section.layout;
  return (
    <section className="relative overflow-hidden">
      <div
        dir={l.direction ?? "rtl"}
        className={`grid ${l.container === "full" ? "w-full" : "mx-auto w-full max-w-7xl"} px-4 sm:px-6 lg:px-8`}
        style={{
          gridTemplateColumns: l.columns.map((c) => `${c}fr`).join(" "),
          gap: l.gap ?? 24,
          paddingTop: l.paddingTop ?? 48,
          paddingBottom: l.paddingBottom ?? 48,
          paddingLeft: l.paddingX ?? 16,
          paddingRight: l.paddingX ?? 16,
          background: l.background || undefined,
          backgroundImage: l.backgroundImage ? `url(${l.backgroundImage})` : undefined,
          backgroundSize: l.backgroundImage ? "cover" : undefined,
          backgroundPosition: l.backgroundImage ? "center" : undefined,
        }}
      >
        {section.columns.map((col, ci) => (
          <div key={ci} className="min-w-0 space-y-4">
            {col.filter((w) => !w.hidden).map((w) => <WidgetView key={w.id} widget={w} data={data} />)}
          </div>
        ))}
      </div>
    </section>
  );
}

function Placeholder({ label }: { label: string }) {
  return <div className="rounded-2xl border border-dashed border-base-300 bg-base-200/50 p-6 text-center text-xs text-base-content/65">{label} — در پیش‌نمایش زنده نمایش داده می‌شود</div>;
}

export function WidgetView({ widget, data }: { widget: WidgetNode; data: PreviewData | null }) {
  const p = widget.props as Record<string, string | number | boolean>;
  const css = styleToCss(widget.style);
  switch (widget.type) {
    case "heading": {
      const Tag = (p.tag === "h1" || p.tag === "h3" || p.tag === "p" ? p.tag : "h2") as "h1" | "h2" | "h3" | "p";
      return <Tag style={{ ...css, fontSize: widget.style.fontSize ?? 28, fontWeight: widget.style.fontWeight ?? 800 }}>{String(p.text ?? "")}</Tag>;
    }
    case "text":
      return <p style={{ ...css, lineHeight: 2, fontSize: widget.style.fontSize ?? 14 }} className="whitespace-pre-wrap">{String(p.text ?? "")}</p>;
    case "image":
      return p.src ? (
        <div className="relative overflow-hidden rounded-2xl" style={{ borderRadius: widget.style.borderRadius ?? 16 }}>
          <OptimizedImage src={String(p.src)} alt={String(p.alt ?? "")} width={1200} height={700} sizes="(max-width: 1024px) 100vw, 1200px" className="h-auto w-full object-cover" />
        </div>
      ) : <Placeholder label="تصویر" />;
    case "button": {
      const variant = String(p.variant ?? "primary");
      const cls = variant === "primary" ? "btn btn-primary" : variant === "secondary" ? "btn btn-secondary" : variant === "outline" ? "btn btn-outline" : "btn btn-ghost";
      return <span className={`${cls} pointer-events-none`} style={css}>{String(p.label ?? "دکمه")}</span>;
    }
    case "iconBox":
      return (
        <div className="block rounded-2xl border border-base-300 bg-base-100 p-5 sm:p-6" style={css}>
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary"><Icon name={(p.icon as never) ?? "BadgeCheck"} size={19} /></span>
          <span className="mt-4 block text-base font-bold text-base-content">{String(p.title ?? "")}</span>
          <span className="mt-2 block text-sm leading-7 text-base-content/65">{String(p.description ?? "")}</span>
        </div>
      );
    case "spacer":
      return <div style={{ height: Number(p.height ?? 32) }} />;
    case "divider":
      return <hr style={{ borderStyle: String(p.style ?? "solid") as React.CSSProperties["borderStyle"] }} className="border-base-300" />;
    case "hero": {
      const heroProperty = data?.featured?.items?.[0] ?? data?.latest?.items?.[0];
      return (
        <div className="grid items-center gap-9 lg:grid-cols-[.92fr_1.08fr] lg:gap-16">
          <div className="min-w-0 text-right">
            {p.eyebrow ? <p className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-base-100/80 px-4 py-2 text-xs font-bold text-primary shadow-sm"><span className="h-2 w-2 rounded-full bg-primary" />{String(p.eyebrow)}</p> : null}
            {p.title ? <h1 className="mt-6 max-w-2xl text-[2.45rem] font-black leading-[1.5] tracking-tight text-base-content sm:text-5xl sm:leading-[1.4] lg:text-[3.65rem]">{String(p.title)}</h1> : null}
            {p.subtitle ? <p className="mt-4 max-w-xl text-sm leading-8 text-base-content/70 sm:text-base">{String(p.subtitle)}</p> : null}
            {p.showStats ? (
              <div className="mt-8 grid max-w-lg grid-cols-3 gap-3 border-t border-base-300 pt-5 sm:gap-8">
                {[[data?.stats?.properties ?? 0, "آگهی فعال"], [data?.stats?.verified ?? 0, "ملک تأییدشده"], [data?.stats?.agencies ?? 0, "آژانس همکار"]].map(([value, label]) => (
                  <div key={String(label)}><p className="text-xl font-black text-primary sm:text-2xl">{formatNumber(Number(value))}</p><p className="mt-1 text-[10px] text-base-content/60 sm:text-xs">{label}</p></div>
                ))}
              </div>
            ) : null}
          </div>
          <div className="relative min-w-0">
            <div className="relative aspect-[1.15/1] overflow-hidden rounded-[2rem] bg-base-200 sm:aspect-[1.35/1] lg:aspect-[1.03/1]">
              <OptimizedImage src={p.imageUrl ? String(p.imageUrl) : heroProperty?.coverImage || stockPhoto("photo-1600607687939-ce8a6c25118c", 1500)} alt={heroProperty?.title || ""} fill sizes="(max-width: 1024px) 100vw, 53vw" className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-neutral/75 via-neutral/5 to-black/10" />
              <div className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-4 text-white sm:inset-x-7 sm:bottom-7">
                <div className="min-w-0"><p className="text-xs font-medium text-white/80">پیشنهاد برای شروع</p><p className="mt-1 truncate text-lg font-black sm:text-2xl">{heroProperty?.title || "خانه‌ای که به شما نزدیک است"}</p></div>
                <span className="shrink-0 rounded-full border border-white/30 bg-base-100/15 px-3 py-2 text-xs font-bold backdrop-blur-md">{heroProperty?.cityName || "سراسر ایران"}</span>
              </div>
            </div>
          </div>
        </div>
      );
    }
    case "searchBox":
      return (
        <div className="card border border-base-300 bg-base-100 p-4 shadow-xl sm:p-6 lg:p-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-base-content sm:text-lg">{String(p.title ?? "جست‌وجوی ملک و اقامتگاه")}</h2>
              {p.subtitle ? <p className="mt-1 text-xs text-base-content/65">{String(p.subtitle)}</p> : null}
            </div>
            <span className="btn btn-sm gap-1.5"><Icon name="Map1" size={16} /> دیدن روی نقشه</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[.85fr_.95fr_1.5fr_auto] lg:gap-4">
            <fieldset className="fieldset"><legend className="fieldset-legend font-bold">نوع معامله</legend>
              <SelectInput defaultValue="" className="w-full"><option value="">همه معاملات</option><option value="sale">خرید ملک</option><option value="rent">رهن و اجاره</option><option value="mortgage">رهن کامل</option><option value="daily">اقامت روزانه</option></SelectInput>
            </fieldset>
            <fieldset className="fieldset"><legend className="fieldset-legend font-bold">دسته‌بندی</legend>
              <SelectInput defaultValue="" className="w-full"><option value="">همه دسته‌ها</option>{(data?.cats ?? []).map((c: any) => <option key={c.id} value={c.slug}>{c.name}</option>)}</SelectInput>
            </fieldset>
            <fieldset className="fieldset"><legend className="fieldset-legend font-bold">مقصد یا نام ملک</legend><TextInput placeholder="مثلاً ویلا در سرعین" className="w-full" /></fieldset>
            <span className="btn btn-primary mt-auto gap-2"><Icon name="SearchNormal1" size={18} /> جست‌وجو</span>
          </div>
        </div>
      );
    case "banner":
      return (
        <div className="grid overflow-hidden rounded-[1.8rem] bg-neutral md:grid-cols-[1.05fr_.95fr]" style={css}>
          <div className="flex flex-col justify-center px-6 py-9 text-white sm:px-10 sm:py-12 lg:px-14">
            {p.title ? <h2 className="text-3xl font-black leading-[1.65] sm:text-4xl">{String(p.title)}</h2> : null}
            {p.subtitle ? <p className="mt-3 max-w-lg text-sm leading-8 text-white/75">{String(p.subtitle)}</p> : null}
            <div className="mt-6 flex flex-wrap gap-3">
              {p.buttonLabel ? <span className="rounded-xl bg-base-100 px-5 py-3 text-sm font-bold text-neutral">{String(p.buttonLabel)}</span> : null}
              {p.secondaryLabel ? <span className="rounded-xl border border-white/30 px-5 py-3 text-sm font-bold text-white">{String(p.secondaryLabel)}</span> : null}
            </div>
          </div>
          <div className="relative min-h-64 bg-primary/60 sm:min-h-80 md:min-h-full">
            {p.imageUrl ? <OptimizedImage src={String(p.imageUrl)} alt="" fill sizes="(max-width: 768px) 100vw, 48vw" className="object-cover" /> : null}
          </div>
        </div>
      );
    case "statsRow": {
      if (p.showTitle && p.title) return <h2 className="text-xl font-extrabold text-base-content md:text-2xl">{String(p.title)}</h2>;
      if (!data) return <Placeholder label="ردیف آمار" />;
      return (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {[[data.stats.properties, "آگهی فعال"], [data.stats.verified, "ملک تأییدشده"], [data.stats.agencies, "آژانس همکار"], [data.stats.featured, "آگهی ویژه"]].map(([v, label]) => (
            <div key={label as string} className="rounded-2xl border border-base-300 bg-base-100 p-5 text-center">
              <p className="text-2xl font-black text-primary">{formatNumber(Number(v))}</p>
              <p className="mt-1 text-xs text-base-content/60">{label as string}</p>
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
            <div key={item.title} className="rounded-2xl border border-base-300 bg-base-100 p-5">
              <Icon name={item.icon} size={22} className="text-primary" />
              <h3 className="mt-3 font-bold text-base-content">{item.title}</h3>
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
              { icon: "Map1" as never, title: "جست‌وجو روی نقشه", desc: "ملک‌ها را در محدوده دلخواه خود پیدا کنید." },
              { icon: "Chart" as never, title: "تخمین قیمت ملک", desc: "قیمت را با توجه به مشخصات و منطقه بررسی کنید." },
              { icon: "MoneyRecive" as never, title: "محاسبه کمیسیون", desc: "هزینه معامله را پیش از توافق برآورد کنید." },
            ].map((t) => (
              <div key={t.title} className="rounded-2xl border border-base-300 bg-base-100 p-5 sm:p-6">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary"><Icon name={t.icon} size={19} /></span>
                <span className="mt-4 block text-base font-bold text-base-content">{t.title}</span>
                <span className="mt-2 block text-sm leading-7 text-base-content/65">{t.desc}</span>
              </div>
            ))}
          </div>
        </div>
      );
    case "html":
      // Drafts are sanitized on save (see sanitizePageDocument); the public
      // renderer sanitizes again at render time.
      return <div style={css} dangerouslySetInnerHTML={{ __html: String(p.html ?? "") }} />;
    case "categoryGrid": {
      const cats = data?.cats ?? [];
      if (!cats.length) return <Placeholder label="شبکه دسته‌بندی‌ها" />;
      return (
        <div>
          <SectionHeader title={p.title ? String(p.title) : undefined} subtitle={p.subtitle ? String(p.subtitle) : undefined} />
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {cats.slice(0, Number(p.limit ?? 6)).map((category: any, index: number) => (
              <div key={category.id} className="group overflow-hidden rounded-2xl border border-base-300 bg-base-100">
                <div className="relative aspect-[1.13/1] overflow-hidden bg-base-200">
                  <OptimizedImage width={720} height={640} sizes="(max-width: 640px) 50vw, 16vw" src={category.coverImage || stockPhoto(categoryPhotos[index % categoryPhotos.length], 720)} alt={category.name} loading="lazy" className="h-full w-full object-cover" />
                  <span className="absolute inset-x-3 bottom-3 text-sm font-extrabold text-white drop-shadow-sm sm:inset-x-4 sm:bottom-4">{category.name}</span>
                </div>
                <div className="flex items-center justify-between px-3 py-3 sm:px-4"><span className="text-[10px] text-base-content/65 sm:text-xs">مشاهده آگهی‌ها</span></div>
              </div>
            ))}
          </div>
        </div>
      );
    }
    case "featuredList": {
      const items = data?.featured?.items ?? [];
      if (!items.length) return <Placeholder label="آگهی‌های ویژه" />;
      return (
        <div>
          <SectionHeader title={p.title ? String(p.title) : undefined} subtitle={p.subtitle ? String(p.subtitle) : undefined} action={p.showAction ? { href: "/properties?featuredOnly=1", label: "دیدن همه منتخب‌ها" } : undefined} />
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{items.slice(0, Number(p.limit ?? 4)).map((prop: any) => <PropertyCard key={prop.id} p={prop} />)}</div>
        </div>
      );
    }
    case "latestList": {
      const featuredIds = new Set((data?.featured?.items ?? []).map((x: any) => x.id));
      const items = (data?.latest?.items ?? []).filter((x: any) => !featuredIds.has(x.id));
      if (!items.length) return <Placeholder label="جدیدترین آگهی‌ها" />;
      return (
        <div>
          <SectionHeader title={p.title ? String(p.title) : undefined} subtitle={p.subtitle ? String(p.subtitle) : undefined} action={p.showAction ? { href: "/properties", label: "مشاهده همه آگهی‌ها" } : undefined} />
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{items.slice(0, Number(p.limit ?? 8)).map((prop: any) => <PropertyCard key={prop.id} p={prop} />)}</div>
        </div>
      );
    }
    case "blogList": {
      const posts = (data?.blogRows ?? []).slice(0, Number(p.limit ?? 3));
      if (!posts.length) return <Placeholder label="آخرین مقالات" />;
      return (
        <div>
          <SectionHeader title={p.title ? String(p.title) : undefined} subtitle={p.subtitle ? String(p.subtitle) : undefined} action={p.showAction ? { href: "/blog", label: "همه مقالات" } : undefined} />
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {posts.map((post: any) => (
              <div key={post.id} className="overflow-hidden rounded-2xl border border-base-300 bg-base-100">
                {post.coverImage ? <div className="relative aspect-[16/9] bg-base-200"><OptimizedImage src={post.coverImage} alt={post.title} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover" /></div> : null}
                <div className="p-5"><h3 className="line-clamp-2 font-bold text-base-content">{post.title}</h3></div>
              </div>
            ))}
          </div>
        </div>
      );
    }
    case "faqList": {
      const rows = data?.faqRows ?? [];
      if (!rows.length) return <Placeholder label="سوالات متداول" />;
      return (
        <div className="grid gap-8 lg:grid-cols-[.7fr_1.3fr]">
          <div>
            <p className="text-xs font-bold text-primary/70">راهنمای شما</p>
            {p.title ? <h2 className="mt-3 text-2xl font-black text-base-content">{String(p.title)}</h2> : null}
            {p.subtitle ? <p className="mt-3 text-sm leading-7 text-base-content/65">{String(p.subtitle)}</p> : null}
          </div>
          <div className="divide-y divide-base-300 border-y border-base-300">
            {rows.map((faq: any) => (
              <details key={faq.id} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-5 text-sm font-bold text-base-content">{faq.question}<span className="text-xl font-normal text-primary/70">+</span></summary>
                <p className="mt-3 text-sm leading-8 text-base-content/70">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      );
    }
    default:
      return <div className="rounded-xl border border-dashed border-base-300 p-4 text-xs text-base-content/65">ویدجت ناشناخته: {widget.type}</div>;
  }
}
