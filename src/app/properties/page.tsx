import Link from "next/link";
import type { Metadata } from "next";
import { PropertyCard } from "@/components/PropertyCard";
import { listCategories, listCities, listProperties } from "@/lib/queries";
import { DEAL_LABELS, SORT_OPTIONS, SITE_URL } from "@/lib/constants";
import { toFa, formatNumber, parseAmount } from "@/lib/format";
import FilterPanel from "./FilterPanel";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";

type SearchParams = {
  q?: string;
  categorySlug?: string;
  deal?: string;
  citySlug?: string;
  minPrice?: string;
  maxPrice?: string;
  minArea?: string;
  maxArea?: string;
  rooms?: string;
  sort?: string;
  featuredOnly?: string;
  verifiedOnly?: string;
  page?: string;
};

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const deal = sp.deal ? DEAL_LABELS[sp.deal] ?? "" : "";
  const title = [deal, sp.q, "آگهی‌های املاک"].filter(Boolean).join(" ");
  return {
    title: title || "آگهی‌های املاک",
    description: `فهرست آگهی‌های ${title} در املاک‌یاب — بزرگترین سامانه املاک ایران.`,
    alternates: { canonical: `${SITE_URL}/properties` },
    openGraph: { title },
  };
}

const PER_PAGE = 12;

export default async function PropertiesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? 1));

  const filters = {
    q: sp.q,
    categorySlug: sp.categorySlug,
    citySlug: sp.citySlug,
    deal: sp.deal,
    minPrice: sp.minPrice ? parseAmount(sp.minPrice) : undefined,
    maxPrice: sp.maxPrice ? parseAmount(sp.maxPrice) : undefined,
    minArea: sp.minArea ? Number(sp.minArea) : undefined,
    maxArea: sp.maxArea ? Number(sp.maxArea) : undefined,
    rooms: sp.rooms ? Number(sp.rooms) : undefined,
    featuredOnly: sp.featuredOnly === "1",
    verifiedOnly: sp.verifiedOnly === "1",
    sort: sp.sort ?? "recent",
    limit: PER_PAGE,
    offset: (page - 1) * PER_PAGE,
  };

  const [result, cats, cities] = await Promise.all([
    listProperties(filters),
    listCategories(),
    listCities(),
  ]);

  const totalPages = Math.max(1, Math.ceil(result.total / PER_PAGE));

  const buildUrl = (patch: Partial<Record<string, string | number | undefined>>) => {
    const params = new URLSearchParams();
    const merged = { ...sp, ...patch } as Record<string, unknown>;
    Object.entries(merged).forEach(([k, v]) => {
      if (v !== undefined && v !== "" && v !== null) params.set(k, String(v));
    });
    return `/properties?${params.toString()}`;
  };

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "خانه", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "آگهی‌ها", item: `${SITE_URL}/properties` },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />

      <div className="border-b border-base-300 bg-base-100">
        <div className="mx-auto max-w-7xl px-4 py-6">
          <nav className="text-xs text-base-content/60">
            <Link href="/" className="hover:text-primary">خانه</Link>
            <span className="mx-2">/</span>
            <span className="text-base-content">آگهی‌های املاک</span>
          </nav>
          <h1 className="mt-3 text-2xl font-semibold text-base-content">آگهی‌های املاک</h1>
          <p className="mt-1 text-sm text-base-content/70">
            {toFa(formatNumber(result.total))} آگهی مطابق فیلترهای شما
            {sp.citySlug ? (
              <> · <Link href={sp.categorySlug ? `/city/${sp.citySlug}/${sp.categorySlug}` : `/city/${sp.citySlug}`} className="font-medium text-primary hover:underline">صفحه اختصاصی این شهر</Link></>
            ) : null}
          </p>
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 lg:grid-cols-[280px_1fr]">
        {/* Filters */}
        <aside className="lg:sticky lg:top-20 lg:self-start">
          <FilterPanel
            sp={sp as Record<string, string | undefined>}
            categories={cats.map((c) => ({ id: c.id, name: c.name, slug: c.slug }))}
            cities={cities.map((c) => ({ id: c.id, name: c.name, slug: c.slug, provinceName: c.provinceName }))}
          />
        </aside>

        {/* Results */}
        <div>
          <div className="mb-4 flex items-center justify-between gap-3 rounded-box shadow-md bg-base-100 px-4 py-3">
            <div className="text-xs text-base-content/70">
              نمایش {toFa((page - 1) * PER_PAGE + 1)} - {toFa(Math.min(page * PER_PAGE, result.total))} از {toFa(formatNumber(result.total))}
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-base-content/60">مرتب‌سازی:</span>
              <div className="flex flex-wrap gap-1">
                {SORT_OPTIONS.map((o) => (
                  <Link
                    key={o.key}
                    href={buildUrl({ sort: o.key, page: 1 })}
                    className={`rounded-field px-2.5 py-1 ${
                      (sp.sort ?? "recent") === o.key
                        ? "bg-primary text-white"
                        : "border border-base-300 text-base-content/70 hover:bg-base-200/60"
                    }`}
                  >
                    {o.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {result.items.length === 0 ? (
            <div className="rounded-box border border-dashed border-base-300 bg-base-100 p-16 text-center">
              <div className="text-base-content/65"><Icon name="SearchNormal1" size={40} /></div>
              <p className="mt-4 font-medium text-base-content">هیچ آگهی‌ای مطابق فیلترها پیدا نشد.</p>
              <Link href="/properties" className="mt-3 inline-block text-sm text-primary hover:underline">پاک‌سازی فیلترها</Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {result.items.map((p) => (
                <PropertyCard key={p.id} p={p} />
              ))}
            </div>
          )}

          {totalPages > 1 ? (
            <div className="mt-8 flex items-center justify-center gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1).slice(0, 10).map((n) => (
                <Link
                  key={n}
                  href={buildUrl({ page: n })}
                  className={`grid h-9 min-w-9 place-items-center rounded-field px-3 text-sm font-semibold ${
                    n === page ? "bg-primary text-white" : "border border-base-300 bg-base-100 text-base-content hover:bg-base-200/60"
                  }`}
                >
                  {toFa(n)}
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}
