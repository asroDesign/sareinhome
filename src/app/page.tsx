import Link from "next/link";
import { PropertyCard } from "@/components/PropertyCard";
import { listCategories, listProperties, getStats } from "@/lib/queries";
import { formatNumber, toFa } from "@/lib/format";
import { seedAll } from "@/lib/seed";
import { archiveExpired, extraSeed } from "@/lib/extraSeed";
import { db } from "@/db";
import { faqs } from "@/db/schema";
import { SITE_URL } from "@/lib/constants";
import { SetupNeeded } from "@/components/SetupNeeded";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  // ─── Bootstrap: seed + auto-archive ─────────────────────────────
  // If the DB schema hasn't been pushed yet (fresh clone), show a friendly
  // setup screen instead of crashing with a raw Postgres error.
  let seedError: string | null = null;
  try {
    const seedResult = await seedAll();
    if (seedResult.skipped === "schema-missing") {
      return <SetupNeeded />;
    }
    await extraSeed();
    await archiveExpired();
  } catch (err) {
    seedError = err instanceof Error ? err.message : String(err);
    return <SetupNeeded error={seedError} />;
  }

  let featured, latest, cats, stats, faqRows;
  try {
    [featured, latest, cats, stats, faqRows] = await Promise.all([
      listProperties({ featuredOnly: true, limit: 8 }),
      listProperties({ limit: 8, sort: "recent" }),
      listCategories(),
      getStats(),
      db.select().from(faqs).orderBy(faqs.sortOrder),
    ]);
  } catch (err) {
    return <SetupNeeded error={err instanceof Error ? err.message : String(err)} />;
  }

  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "املاک‌یاب",
    url: SITE_URL,
    potentialAction: {
      "@type": "SearchAction",
      target: `${SITE_URL}/properties?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };

  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "RealEstateAgent",
    name: "املاک‌یاب",
    url: SITE_URL,
    areaServed: "IR",
    logo: `${SITE_URL}/logo.png`,
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqRows.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify([websiteJsonLd, orgJsonLd, faqJsonLd]) }}
      />

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-bl from-emerald-600 via-teal-600 to-cyan-700 text-white">
        <div className="absolute inset-0 opacity-10">
          <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>
        </div>

        <div className="relative mx-auto max-w-7xl px-4 pt-14 pb-8 md:pt-20">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-medium backdrop-blur">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-300"></span>
              بیش از {toFa(formatNumber(stats.properties))} آگهی فعال در سراسر ایران
            </div>
            <h1 className="mt-6 text-3xl font-extrabold leading-tight md:text-5xl">
              خانه‌ی رویایی‌ات را در املاک‌یاب پیدا کن
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-white/85 md:text-base">
              جامع‌ترین سامانه آگهی خرید، فروش، رهن، اجاره و رزرو روزانه املاک با جستجوی هوشمند،
              نقشه، قیمت‌گذاری آنلاین و آژانس‌های تایید شده.
            </p>
          </div>

          {/* Search bar */}
          <form action="/properties" method="get" className="mx-auto mt-8 max-w-4xl">
            <div className="grid grid-cols-1 gap-2 rounded-2xl bg-white p-3 shadow-2xl md:grid-cols-[1fr_1fr_1fr_auto]">
              <select
                name="deal"
                className="rounded-xl border border-slate-200 px-3 py-3 text-sm text-slate-700 outline-none focus:border-emerald-500"
                defaultValue=""
              >
                <option value="">نوع معامله</option>
                <option value="sale">خرید</option>
                <option value="rent">اجاره</option>
                <option value="mortgage">رهن کامل</option>
                <option value="daily">اجاره روزانه</option>
                <option value="preSale">پیش‌فروش</option>
              </select>
              <select
                name="categorySlug"
                className="rounded-xl border border-slate-200 px-3 py-3 text-sm text-slate-700 outline-none focus:border-emerald-500"
                defaultValue=""
              >
                <option value="">نوع ملک</option>
                {cats.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                name="q"
                placeholder="نام منطقه، محله یا کلمه کلیدی..."
                className="rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-emerald-500"
              />
              <button className="rounded-xl bg-gradient-to-l from-emerald-600 to-teal-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:shadow-md">
                جستجو 🔍
              </button>
            </div>
          </form>

          {/* Quick stats */}
          <div className="mx-auto mt-10 grid max-w-4xl grid-cols-2 gap-3 md:grid-cols-4">
            {[
              { label: "آگهی فعال", value: stats.properties, icon: "🏠" },
              { label: "آگهی تایید شده", value: stats.verified, icon: "✅" },
              { label: "آگهی ویژه", value: stats.featured, icon: "⭐" },
              { label: "آژانس‌های همکار", value: stats.agencies, icon: "🏢" },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-xl border border-white/15 bg-white/10 p-4 text-center backdrop-blur"
              >
                <div className="text-2xl">{s.icon}</div>
                <div className="mt-1 text-lg font-extrabold text-white font-num">
                  {toFa(formatNumber(s.value))}
                </div>
                <div className="text-xs text-white/75">{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* wave */}
        <svg className="block h-16 w-full text-slate-50" viewBox="0 0 1440 60" preserveAspectRatio="none" fill="currentColor">
          <path d="M0,32L80,32C160,32,320,32,480,37.3C640,43,800,53,960,48C1120,43,1280,21,1360,10.7L1440,0L1440,60L0,60Z" />
        </svg>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-4 pb-6">
        <SectionHeader title="جستجو بر اساس دسته‌بندی" subtitle="سریع‌ترین راه رسیدن به ملک ایده‌آل" />
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {cats.slice(0, 12).map((c) => (
            <Link
              key={c.id}
              href={`/properties?categorySlug=${c.slug}`}
              className="card-hover flex flex-col items-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-center"
            >
              <div className="grid h-12 w-12 place-items-center rounded-xl bg-emerald-50 text-2xl">
                {c.icon}
              </div>
              <div className="text-xs font-semibold text-slate-700">{c.name}</div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured */}
      <section className="mx-auto max-w-7xl px-4 py-10">
        <SectionHeader
          title="آگهی‌های ویژه"
          subtitle="منتخب برترین املاک تایید شده"
          action={{ href: "/properties?featuredOnly=1", label: "مشاهده همه" }}
        />
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featured.items.map((p) => (
            <PropertyCard key={p.id} p={p} />
          ))}
        </div>
      </section>

      {/* CTA Banner */}
      <section className="mx-auto max-w-7xl px-4 py-6">
        <div className="grid gap-4 md:grid-cols-3">
          <CTA color="from-indigo-500 to-purple-600" icon="🗺️" title="نقشه هوشمند املاک" desc="جستجوی روی نقشه، فیلتر روی محدوده و نمایش خوشه‌ای" href="/map" />
          <CTA color="from-amber-500 to-orange-600" icon="📊" title="تخمین قیمت ملک" desc="محاسبه آنلاین قیمت با در نظر گرفتن ضرایب منطقه" href="/tools/price-estimator" />
          <CTA color="from-rose-500 to-pink-600" icon="🧮" title="محاسبه کمیسیون" desc="فرمول رسمی کمیسیون خرید، اجاره و پیش‌فروش" href="/tools/commission" />
        </div>
      </section>

      {/* Latest */}
      <section className="mx-auto max-w-7xl px-4 py-10">
        <SectionHeader
          title="جدیدترین آگهی‌ها"
          subtitle="آخرین املاک ثبت شده در سامانه"
          action={{ href: "/properties", label: "مشاهده همه" }}
        />
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {latest.items.map((p) => (
            <PropertyCard key={p.id} p={p} />
          ))}
        </div>
      </section>

      {/* Why us */}
      <section className="mx-auto max-w-7xl px-4 py-10">
        <SectionHeader title="چرا املاک‌یاب؟" subtitle="یک تجربه کاملاً حرفه‌ای و امن" />
        <div className="mt-6 grid gap-4 md:grid-cols-3 lg:grid-cols-4">
          {[
            { icon: "🛡️", t: "امنیت کامل", d: "احراز هویت، JWT، محافظ CSRF/XSS و Audit Log" },
            { icon: "⚡", t: "سرعت خیره‌کننده", d: "Core Web Vitals سبز، SSR و کش پیشرفته" },
            { icon: "🔍", t: "SEO حرفه‌ای", d: "Schema.org، JSON-LD، سایت‌مپ، Meta پویا" },
            { icon: "💬", t: "چت آنلاین", d: "پیام‌رسانی Realtime بین کاربر و آژانس" },
            { icon: "📱", t: "موبایل فرست", d: "طراحی ریسپانسیو و PWA-Ready" },
            { icon: "🌐", t: "چندین شهر", d: "پشتیبانی از تمام استان‌ها و مناطق ایران" },
            { icon: "💳", t: "پرداخت امن", d: "درگاه زرین‌پال و کیف پول اختصاصی" },
            { icon: "🎯", t: "پکیج‌های هوشمند", d: "نمایش ویژه، نردبان، فوری، تور مجازی" },
          ].map((f) => (
            <div key={f.t} className="card-hover rounded-2xl border border-slate-200 bg-white p-5">
              <div className="text-3xl">{f.icon}</div>
              <div className="mt-3 font-bold text-slate-900">{f.t}</div>
              <p className="mt-2 text-xs leading-6 text-slate-600">{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-4xl px-4 py-10">
        <SectionHeader title="سوالات متداول" subtitle="پاسخ به رایج‌ترین پرسش‌های شما" />
        <div className="mt-6 space-y-3">
          {faqRows.map((f) => (
            <details key={f.id} className="group rounded-xl border border-slate-200 bg-white p-4 open:shadow-sm">
              <summary className="cursor-pointer list-none text-sm font-bold text-slate-900">
                <div className="flex items-center justify-between">
                  <span>{f.question}</span>
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-emerald-50 text-emerald-700 transition group-open:rotate-45">+</span>
                </div>
              </summary>
              <p className="mt-3 text-sm leading-7 text-slate-600">{f.answer}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}

function SectionHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: { href: string; label: string };
}) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900 md:text-2xl">{title}</h2>
        {subtitle ? <p className="mt-1 text-xs text-slate-500 md:text-sm">{subtitle}</p> : null}
      </div>
      {action ? (
        <Link
          href={action.href}
          className="whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-emerald-500 hover:text-emerald-700"
        >
          {action.label} ←
        </Link>
      ) : null}
    </div>
  );
}

function CTA({ color, icon, title, desc, href }: { color: string; icon: string; title: string; desc: string; href: string }) {
  return (
    <Link
      href={href}
      className={`card-hover relative overflow-hidden rounded-2xl bg-gradient-to-br ${color} p-6 text-white`}
    >
      <div className="text-4xl">{icon}</div>
      <div className="mt-3 text-lg font-bold">{title}</div>
      <p className="mt-1 text-sm text-white/85">{desc}</p>
      <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-white/90">
        ورود <span aria-hidden>←</span>
      </div>
    </Link>
  );
}
