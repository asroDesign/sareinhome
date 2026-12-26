import Link from "next/link";
import { PropertyCard, type PropertyCardData } from "@/components/PropertyCard";
import { Icon } from "@/components/Icon";
import { DEAL_LABELS, SITE_URL } from "@/lib/constants";
import { formatPrice, formatNumber, toFa } from "@/lib/format";
import { ListingsMap, type MapPin } from "@/components/map/ListingsMap";
import { HoverListItem, MapHoverProvider } from "@/components/map/MapHover";

type CountRow = { slug: string; name: string; count: number };
type Item = PropertyCardData & { id: number };

export function CityPageShell({
  city, category, summary, counts, items, mapPoints, page, perPage, basePath,
}: {
  city: { name: string; slug: string; provinceName: string };
  category?: { name: string; slug: string; dealType: string };
  summary: { total: number; minPrice: number | null; avgPerMeter: number | null };
  counts: CountRow[];
  items: Item[];
  mapPoints: MapPin[];
  page: number;
  perPage: number;
  basePath: string;
}) {
  const totalPages = Math.max(1, Math.ceil(summary.total / perPage));
  const title = category ? `${category.name} در ${city.name}` : `املاک در ${city.name}`;
  const priceLabel = category?.dealType === "rent" ? "کمترین اجاره" : category?.dealType === "daily" ? "کمترین نرخ شبانه" : category?.dealType === "mortgage" ? "کمترین رهن" : "کمترین قیمت";
  const deal = category ? DEAL_LABELS[category.dealType] ?? "" : "";
  const href = (n: number) => (n > 1 ? `${basePath}?page=${n}` : basePath);
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "خانه", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: `املاک در ${city.name}`, item: `${SITE_URL}/city/${city.slug}` },
      ...(category ? [{ "@type": "ListItem", position: 3, name: category.name, item: `${SITE_URL}${basePath}` }] : []),
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd).replace(/</g, "\\u003c") }} />

      <div className="border-b border-base-300 bg-base-100">
        <div className="mx-auto max-w-7xl px-4 py-6">
          <nav className="flex flex-wrap items-center gap-2 text-xs text-base-content/60">
            <Link href="/" className="hover:text-primary">خانه</Link>
            <span>/</span>
            {category ? (
              <>
                <Link href={`/city/${city.slug}`} className="hover:text-primary">املاک در {city.name}</Link>
                <span>/</span>
                <span className="text-base-content">{category.name}</span>
              </>
            ) : (
              <span className="text-base-content">املاک در {city.name}</span>
            )}
          </nav>
          <h1 className="mt-3 text-2xl font-semibold text-base-content">{title}</h1>
          <p className="mt-2 max-w-3xl text-sm leading-7 text-base-content/70">
            {summary.total > 0
              ? <>
                  {toFa(formatNumber(summary.total))} {category ? `آگهی ${category.name} در ${city.name}` : `آگهی ملک در ${city.name}`} {city.provinceName !== city.name ? `(${city.provinceName}) ` : ""}از املاک‌یاب در این صفحه آمده است.
                  {summary.minPrice ? <> {priceLabel}: <b className="font-num">{formatPrice(summary.minPrice)}</b>.</> : null}
                  {category?.dealType === "sale" && summary.avgPerMeter ? <> میانگین قیمت هر متر در این دسته: <b className="font-num">{formatPrice(summary.avgPerMeter)}</b>.</> : null}
                </>
              : <>در حال حاضر آگهی فعالی در این بخش برای {city.name} ثبت نشده است. آگهی‌های سایر بخش‌ها را در فهرست زیر ببینید.</>}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={`/properties?citySlug=${city.slug}${category ? `&categorySlug=${category.slug}` : ""}`} className="btn btn-secondary btn-outline btn-sm">
              <Icon name="SearchNormal1" size={14} /> جستجوی پیشرفته در این بخش
            </Link>
            {deal ? <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">{deal}</span> : null}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8">
        {counts.length > 0 ? (
          <div className="mb-6 flex flex-wrap gap-2">
            <Link href={`/city/${city.slug}`} className={`rounded-full border px-3 py-1.5 text-xs font-medium ${!category ? "border-primary/50 bg-primary/10 text-primary" : "border-base-300 text-base-content/70 hover:bg-base-200/60"}`}>
              همه بخش‌ها
            </Link>
            {counts.map((c) => (
              <Link
                key={c.slug}
                href={`/city/${city.slug}/${c.slug}`}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium ${category?.slug === c.slug ? "border-primary/50 bg-primary/10 text-primary" : "border-base-300 text-base-content/70 hover:bg-base-200/60"}`}
              >
                {c.name} <span className="font-num">({toFa(c.count)})</span>
              </Link>
            ))}
          </div>
        ) : null}

        {items.length > 0 || mapPoints.length > 0 ? (
          // Map first: in this RTL page that puts the map on the right and the list on the left.
          <MapHoverProvider>
            <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
              <div className="lg:sticky lg:top-24">
                <div className="mb-2 text-xs text-base-content/65">
                  {mapPoints.length > 0 ? <>{toFa(mapPoints.length)} آگهی روی نقشه. </> : null}
                  با هاور روی پین، آگهی متناظر در فهرست مشخص می‌شود و با کلیک روی پین، صفحهٔ آگهی باز می‌شود.
                </div>
                <ListingsMap points={mapPoints} heightClassName="h-[55vh] lg:h-[calc(100vh-9rem)] lg:min-h-[420px]" />
              </div>
              <div>
                {items.length > 0 ? (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {items.map((p) => (
                      <HoverListItem key={p.id} id={p.id}>
                        <PropertyCard p={p} />
                      </HoverListItem>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          </MapHoverProvider>
        ) : null}

        {totalPages > 1 ? (
          <div className="mt-8 flex items-center justify-center gap-1">
            {Array.from({ length: Math.min(totalPages, 10) }, (_, i) => i + 1).map((n) => (
              <Link
                key={n}
                href={href(n)}
                className={`grid h-9 min-w-9 place-items-center rounded-field px-3 text-sm font-semibold ${n === page ? "bg-primary text-white" : "border border-base-300 bg-base-100 text-base-content hover:bg-base-200/60"}`}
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
