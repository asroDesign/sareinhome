import { after } from "next/server";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { properties } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { getPropertyBySlug, getRelatedProperties } from "@/lib/queries";
import { propertyHref } from "@/lib/property-url";
import { PropertyCard } from "@/components/PropertyCard";
import { DEAL_LABELS } from "@/lib/constants";
import { getSiteUrl } from "@/lib/site-url";
import { featureDefinitions } from "@/db/schema";

import { formatArea, formatNumber, formatPrice, timeAgo, toFa } from "@/lib/format";
import { ChatDrawer } from "@/components/ChatDrawer";
import { BookingWidget, MediaTabs, PriceChart, ReportButton, ShareBar, SmartPrice } from "@/components/PropertyExtras";
import { PropertyReviews } from "@/components/PropertyReviews";
import { PropertyGallery } from "@/components/PropertyGallery";
import { AddToCaseFileButton, FavoriteToggle, PrintButton } from "@/components/PropertyActions";
import { Icon, type IconName } from "@/components/Icon";
import { bookings, inquiries, inquiryResponses, priceHistory } from "@/db/schema";
import { and, asc, inArray, lte } from "drizzle-orm";
import { expireStaleResponses, isResponseBookable } from "@/lib/inquiry";
import { getSessionUser } from "@/lib/auth";
import { renderStoredRichContent, richTextToPlainText } from "@/lib/rich-html";
import { categoryProfile } from "@/lib/category-profile";
import { recordPropertyView, visitorKey } from "@/lib/property-views";
import ViewingRequest from "@/components/ViewingRequest";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const SITE_URL = await getSiteUrl();
  const { slug } = await params;
  const viewer = await getSessionUser();
  const row = await getPropertyBySlug(slug, viewer?.id ?? null, viewer?.role === "admin");
  if (!row) notFound();
  const p = row.property;
  return {
    title: p.metaTitle ?? p.title,
    description: p.metaDescription?.trim() || richTextToPlainText(p.description).slice(0, 155),
    keywords: p.metaKeywords ?? undefined,
    alternates: { canonical: `${SITE_URL}${propertyHref(p.slug)}` },
    ...(row.isPreview ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      title: p.title,
      description: p.metaDescription?.trim() || richTextToPlainText(p.description).slice(0, 155),
      images: p.coverImage ? [p.coverImage] : [],
      type: "website",
      url: `${SITE_URL}${propertyHref(p.slug)}`,
      locale: "fa_IR",
    },
  };
}

export default async function PropertyPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ inquiryResponse?: string }> }) {
  const SITE_URL = await getSiteUrl();
  const { slug } = await params;
  const sp = await searchParams;
  const currentUser = await getSessionUser();
  const row = await getPropertyBySlug(slug, currentUser?.id ?? null, currentUser?.role === "admin");
  if (!row) notFound();

  const p = row.property;

  // Host inquiry offer (only while its validity window is open).
  let inquiryOffer: { id: number; offerPrice: number; expiresAt: string | null; checkIn: string; checkOut: string; guests: number } | null = null;
  const offerId = Number(sp.inquiryResponse ?? 0);
  if (Number.isSafeInteger(offerId) && offerId > 0) {
    await expireStaleResponses();
    const [resp] = await db.select().from(inquiryResponses).where(eq(inquiryResponses.id, offerId)).limit(1);
    const [inq] = resp ? await db.select().from(inquiries).where(eq(inquiries.id, resp.inquiryId)).limit(1) : [];
    if (resp && inq && resp.propertyId === p.id && isResponseBookable(resp) && currentUser && currentUser.phone === inq.requesterPhone) {
      inquiryOffer = {
        id: resp.id, offerPrice: resp.offerPrice,
        expiresAt: resp.expiresAt ? resp.expiresAt.toISOString() : null,
        checkIn: inq.checkIn.toISOString().slice(0, 10), checkOut: inq.checkOut.toISOString().slice(0, 10),
        guests: inq.guests,
      };
    }
  }
  const cat = row.category;
  const specProfile = categoryProfile(row.category.slug);
  const isPreview = row.isPreview;

  // Increment view count (fire-and-forget)
  if (!isPreview) {
    const viewer = await visitorKey(currentUser?.id ?? null);
    after(() => recordPropertyView(p.id, viewer).catch((err) => console.error("view count failed", err)));
  }

  const relatedPromise = getRelatedProperties(p.id, cat.id, p.cityId, 4);
  const chartPromise = p.neighborhoodId
    ? db
        .select()
        .from(priceHistory)
        .where(eq(priceHistory.neighborhoodId, p.neighborhoodId))
        .orderBy(asc(priceHistory.monthKey))
    : Promise.resolve([]);
  const featureKeys = p.features ?? [];
  const featureRowsPromise = featureKeys.length
    ? db
        .select({ key: featureDefinitions.key, label: featureDefinitions.label, groupName: featureDefinitions.groupName, icon: featureDefinitions.icon })
        .from(featureDefinitions)
        .where(inArray(featureDefinitions.key, featureKeys))
    : Promise.resolve([]);
  const [related, chart, featureRows] = await Promise.all([relatedPromise, chartPromise, featureRowsPromise]);
  let canReview = false;
  if (!isPreview && currentUser && cat.dealType === "daily") {
    const past = await db
      .select({ id: bookings.id })
      .from(bookings)
      .where(and(
        eq(bookings.propertyId, p.id),
        eq(bookings.guestPhone, currentUser.phone),
        inArray(bookings.status, ["confirmed", "completed"]),
        lte(bookings.checkOut, new Date()),
      ))
      .limit(1);
    canReview = past.length > 0;
  }



  // Compute suggested price on-the-fly using similar properties (for sale-type only)
  let smartPriceStats: {
    avg: number | null; min: number | null; max: number | null; samples: number;
  } = { avg: null, min: null, max: null, samples: 0 };
  if (p.area && (cat.dealType === "sale" || cat.dealType === "preSale")) {
    const areaLow = Math.round(p.area * 0.8);
    const areaHigh = Math.round(p.area * 1.2);
    const [row] = await db.execute<{ avg: number | null; min: number | null; max: number | null; samples: number }>(sql`
      select
        avg(price_per_meter)::bigint as avg,
        min(price_per_meter)::bigint as min,
        max(price_per_meter)::bigint as max,
        count(*)::int as samples
      from properties
      where category_id = ${cat.id}
        and city_id = ${p.cityId}
        and status = 'published'
        and price_per_meter is not null
        and area between ${areaLow} and ${areaHigh}
        and id <> ${p.id}
    `).then((r) => r.rows);
    smartPriceStats = {
      avg: row?.avg == null ? null : Number(row.avg),
      min: row?.min == null ? null : Number(row.min),
      max: row?.max == null ? null : Number(row.max),
      samples: row?.samples ?? 0,
    };
  }
  const displaySuggestedTotal = p.manualPriceOverride && p.suggestedPrice
    ? p.suggestedPrice
    : smartPriceStats.avg && p.area
      ? smartPriceStats.avg * p.area
      : p.suggestedPrice;
  const displaySuggestedPerMeter = p.manualPriceOverride && p.suggestedPricePerMeter
    ? p.suggestedPricePerMeter
    : smartPriceStats.avg ?? p.suggestedPricePerMeter;

  // Load feature definitions dynamically
  const featureGroups: Record<string, Array<(typeof featureRows)[number]>> = {};
  for (const f of featureRows) {
    if (!featureGroups[f.groupName]) featureGroups[f.groupName] = [];
    featureGroups[f.groupName].push(f);
  }

  const dealLabel = DEAL_LABELS[cat.dealType] ?? cat.dealType;

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.title,
    description: richTextToPlainText(p.description),
    image: [p.coverImage, ...(p.images ?? [])].filter(Boolean),
    brand: { "@type": "Organization", name: "املاک‌یاب" },
    offers: p.price
      ? {
          "@type": "Offer",
          priceCurrency: "IRR",
          price: p.price * 10,
          availability: "https://schema.org/InStock",
          url: `${SITE_URL}${propertyHref(p.slug)}`,
        }
      : undefined,
  };

  const placeJsonLd = {
    "@context": "https://schema.org",
    "@type": "Residence",
    name: p.title,
    address: {
      "@type": "PostalAddress",
      addressCountry: "IR",
      addressRegion: row.province?.name,
      addressLocality: row.city?.name,
      streetAddress: p.address ?? undefined,
    },
    geo: p.lat && p.lng ? { "@type": "GeoCoordinates", latitude: p.lat, longitude: p.lng } : undefined,
    numberOfRooms: p.rooms ?? undefined,
    floorSize: p.area
      ? { "@type": "QuantitativeValue", value: p.area, unitCode: "MTK" }
      : undefined,
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "خانه", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "آگهی‌ها", item: `${SITE_URL}/properties` },
      { "@type": "ListItem", position: 3, name: cat.name, item: `${SITE_URL}/properties?categorySlug=${cat.slug}` },
      { "@type": "ListItem", position: 4, name: p.title, item: `${SITE_URL}${propertyHref(p.slug)}` },
    ],
  };

  const images = [p.coverImage, ...(p.images ?? [])].filter(Boolean) as string[];
  const priceLabel = cat.dealType === "daily"
    ? `${formatPrice(p.dailyPrice)} / شب`
    : cat.dealType === "rent"
      ? `ودیعه ${formatPrice(p.mortgagePrice)} + اجاره ${formatPrice(p.rentPrice)}`
      : cat.dealType === "mortgage"
        ? `رهن کامل ${formatPrice(p.mortgagePrice)}`
        : formatPrice(p.price);

  // Stay listings have a booking-first detail page, separate from sale/rent ads.
  if (cat.dealType === "daily") {
    return (
      <div className="min-h-screen bg-base-200 pb-16">
        {!isPreview ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([productJsonLd, placeJsonLd, breadcrumbJsonLd]).replace(/</g, "\\u003c") }} /> : null}
        <div className="mx-auto max-w-7xl px-4 pt-5">
          <nav className="flex items-center gap-2 overflow-hidden text-xs text-base-content/60">
            <Link href="/" className="hover:text-primary">خانه</Link><span>/</span>
            <Link href="/daily" className="hover:text-primary">اقامتگاه‌های روزانه</Link><span>/</span>
            <span className="truncate font-semibold text-base-content">{p.title}</span>
          </nav>
          {isPreview ? <PreviewNotice status={p.status} expired={Boolean(p.expiresAt && p.expiresAt <= new Date())} /> : null}
          <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="flex flex-wrap gap-2"><span className="rounded-full bg-success/10 px-3 py-1 text-xs font-medium text-success">اقامتگاه روزانه</span>{p.isVerified && <Badge icon="BadgeCheck" label="میزبان تأییدشده" className="border-info/30 bg-info/10 text-info" />}</div>
              <h1 className="mt-3 text-2xl font-semibold leading-relaxed text-base-content sm:text-3xl">{p.title}</h1>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-base-content/60"><Icon name="MapPin" size={16} className="text-primary" />{row.neighborhood?.name ? `${row.neighborhood.name}، ` : ""}{row.city?.name}، {row.province?.name}</p>
            </div>
            {!isPreview ? <div className="flex items-center gap-2"><FavoriteToggle propertyId={p.id} /><PrintButton /></div> : null}
          </div>
          <div className="mt-5"><PropertyGallery images={images} alt={p.title} /></div>

          <div className="mt-7 grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_390px]">
            <main className="min-w-0 space-y-5">
              <section className="grid grid-cols-2 gap-3 rounded-box shadow-md bg-base-100 p-4 sm:grid-cols-4 sm:p-5">
                <StayFact label="ظرفیت مهمان" value={p.maxGuests ? `${toFa(p.maxGuests)} نفر` : "با هماهنگی میزبان"} />
                <StayFact label="اتاق خواب" value={p.rooms ? `${toFa(p.rooms)} اتاق` : "—"} />
                <StayFact label="سرویس بهداشتی" value={p.bathrooms ? toFa(p.bathrooms) : "—"} />
                <StayFact label="متراژ" value={formatArea(p.area)} />
              </section>
              <section className="rounded-box shadow-md bg-base-100 p-5 sm:p-7">
                <h2 className="text-lg font-semibold text-base-content">درباره اقامتگاه</h2>
                <div className="prose-content mt-3" dangerouslySetInnerHTML={{ __html: renderStoredRichContent(p.description) }} />
              </section>
              <MediaTabs images={images} videos={p.videos ?? []} virtualTourUrl={p.virtualTourUrl} floorPlanUrl={p.floorPlanUrl} threeDModelUrl={p.threeDModelUrl} brochureUrl={p.brochureUrl} />
              {featureRows.length > 0 && <section className="rounded-box shadow-md bg-base-100 p-5 sm:p-7"><h2 className="text-lg font-semibold text-base-content">امکانات اقامتگاه</h2><div className="mt-4 space-y-4">{Object.entries(featureGroups).map(([group, items]) => <div key={group}><div className="mb-2 text-xs font-medium text-base-content/60">{group}</div><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{items.map((f) => <div key={f.key} className="rounded-box bg-base-200/60 px-3 py-2.5 text-sm text-base-content"><Icon name="TickCircle" size={18} className="ml-2 inline-block align-middle text-primary" />{f.label}</div>)}</div></div>)}</div></section>}
              {p.lat && p.lng && <section className="rounded-box shadow-md bg-base-100 p-5 sm:p-7"><h2 className="font-semibold text-base-content">موقعیت اقامتگاه</h2><p className="mt-1 text-sm text-base-content/60">{p.address ?? `${row.city?.name}، ${row.province?.name}`}</p><div className="mt-4 aspect-[16/8] overflow-hidden rounded-box"><iframe title="موقعیت اقامتگاه روی نقشه" className="h-full w-full" loading="lazy" src={`https://www.openstreetmap.org/export/embed.html?bbox=${p.lng - 0.01},${p.lat - 0.01},${p.lng + 0.01},${p.lat + 0.01}&layer=mapnik&marker=${p.lat},${p.lng}`} /></div></section>}
              {!isPreview ? <PropertyReviews propertyId={p.id} canReview={canReview} currentUserName={currentUser?.name} /> : null}
              {related.length > 0 && <section><h2 className="mb-4 text-lg font-semibold text-base-content">اقامتگاه‌های مشابه</h2><div className="grid gap-4 sm:grid-cols-2">{related.map((rp) => <PropertyCard key={rp.id} p={rp} />)}</div></section>}
              {!isPreview ? <ShareBar url={`${SITE_URL}${propertyHref(p.slug)}`} title={p.title} /> : null}
            </main>
            <aside className="space-y-4 lg:sticky lg:top-24">
              {isPreview ? <div className="rounded-box border border-warning/30 bg-warning/10 p-5 text-sm font-semibold leading-7 text-warning">رزرو این اقامتگاه پس از انتشار آگهی فعال می‌شود.</div> : <BookingWidget propertyId={p.id} pricePerNight={p.dailyPrice ?? 0} options={{ askGuestCount: p.askGuestCount ?? true, askCarCount: p.askCarCount ?? false, maxGuests: p.maxGuests, maxCars: p.maxCars }} offer={inquiryOffer} />}
              {!isPreview ? <section className="rounded-box shadow-md bg-base-100 p-5"><h2 className="text-sm font-semibold text-base-content">درباره میزبان</h2><p className="mt-2 text-sm leading-7 text-base-content/60">برای هماهنگی بیشتر، پیش از سفر با میزبان گفتگو کنید.</p><div className="mt-3"><ChatDrawer propertyId={p.id} propertyTitle={p.title} /></div><div className="mt-2"><ReportButton propertyId={p.id} /></div></section> : null}
            </aside>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {!isPreview ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([productJsonLd, placeJsonLd, breadcrumbJsonLd]).replace(/</g, "\\u003c") }} /> : null}

      <div className="border-b border-base-300 bg-base-100/90 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 py-4">
          <nav className="flex items-center gap-2 overflow-hidden text-xs text-base-content/60">
            <Link href="/" aria-label="خانه" className="shrink-0 hover:text-primary"><Icon name="Home2" size={15} /></Link>
            <Icon name="ArrowLeft2" size={13} className="shrink-0 text-base-content/60" />
            <Link href="/properties" className="shrink-0 hover:text-primary">آگهی‌ها</Link>
            <Icon name="ArrowLeft2" size={13} className="shrink-0 text-base-content/60" />
            <Link href={`/properties?categorySlug=${cat.slug}`} className="shrink-0 hover:text-primary">{cat.name}</Link>
            <Icon name="ArrowLeft2" size={13} className="shrink-0 text-base-content/60" />
            <span className="truncate font-medium text-base-content">{p.title}</span>
          </nav>
        </div>
      </div>

      <div className="min-h-screen bg-base-200 pb-16">
      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:py-10">
          {isPreview ? <PreviewNotice status={p.status} expired={Boolean(p.expiresAt && p.expiresAt <= new Date())} /> : null}
          <section>
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-primary px-3 py-1.5 text-xs font-medium text-white shadow-sm">{dealLabel}</span>
              <span className="rounded-full border border-base-300 bg-base-100 px-3 py-1.5 text-xs font-medium text-base-content">{cat.name}</span>
              {p.isVerified ? <Badge icon="BadgeCheck" label="تایید شده" className="border-success/30 bg-success/10 text-success" /> : null}
              {p.isFeatured ? <Badge icon="Sparkles" label="ویژه" className="border-warning/30 bg-warning/10 text-warning" /> : null}
              {p.isUrgent ? <Badge icon="Activity" label="فوری" className="border-error/30 bg-error/10 text-error" /> : null}
            </div>
            <h1 className="max-w-3xl text-2xl font-semibold leading-[1.6] tracking-tight text-base-content sm:text-3xl">{p.title}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-base-content/60">
              <span className="flex items-center gap-1.5"><Icon name="MapPin" size={16} className="text-primary" />{row.neighborhood?.name}، {row.city?.name}، {row.province?.name}</span>
              {row.city ? <Link href={`/city/${row.city.slug}/${cat.slug}`} className="font-medium text-primary hover:underline">{cat.name} در {row.city.name}</Link> : null}
              <span className="flex items-center gap-1.5"><Icon name="Eye" size={15} />{toFa(formatNumber(p.views))} بازدید</span>
              <span className="flex items-center gap-1.5"><Icon name="Heart" size={15} />{toFa(formatNumber(p.favoritesCount))} علاقه‌مندی</span>
              <span className="flex items-center gap-1.5"><Icon name="Clock" size={15} />{timeAgo(p.publishedAt)}</span>
            </div>
          </section>

          <PropertyGallery images={images} alt={p.title} />

      <div className="mt-8 grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* Main */}
        <main className="min-w-0 space-y-6 lg:col-start-1 lg:row-start-1">
          <section className="rounded-box shadow-md bg-base-100 p-5 shadow-md sm:p-7">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-base-content/65">مشخصات اصلی ملک</div>
                <h2 className="mt-1 text-lg font-semibold text-base-content">همه‌چیز در یک نگاه</h2>
              </div>
              <span className="rounded-full bg-base-200 px-3 py-1 text-xs font-medium text-base-content/60">کد آگهی {toFa(p.id)}</span>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {/* Only the specs that apply to this category are shown. */}
              {specProfile.fields.has("area") ? <Spec icon="Ruler" label={specProfile.kind === "land" ? "مساحت زمین" : specProfile.kind === "oldHouse" ? "متراژ بنا" : "متراژ"} value={formatArea(p.area)} /> : null}
              {specProfile.fields.has("rooms") ? <Spec icon="BedDouble" label="اتاق خواب" value={p.rooms ? `${toFa(p.rooms)} خواب` : "—"} /> : null}
              {specProfile.fields.has("bathrooms") ? <Spec icon="Bath" label="سرویس" value={p.bathrooms ? toFa(p.bathrooms) : "—"} /> : null}
              {specProfile.fields.has("floor") ? <Spec icon="Buildings2" label="طبقه" value={p.floor !== null ? `${toFa(p.floor)} از ${toFa(p.totalFloors)}` : "—"} /> : null}
              {specProfile.fields.has("yearBuilt") ? <Spec icon="Calendar1" label="سال ساخت" value={p.yearBuilt ? toFa(p.yearBuilt) : "—"} /> : null}
              {specProfile.fields.has("direction") ? <Spec icon="Compass" label="جهت" value={p.direction ?? "—"} /> : null}
              {specProfile.fields.has("documentType") ? <Spec icon="FileCheck2" label="نوع سند" value={p.documentType ?? "—"} /> : null}
              {specProfile.fields.has("landArea") ? <Spec icon="LandPlot" label="مساحت زمین" value={formatArea(p.landArea)} /> : null}
            </div>
          </section>

          {/* Description */}
          <div className="rounded-box shadow-md bg-base-100 p-6 sm:p-7">
            <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-box bg-primary/10 text-primary"><Icon name="DocumentText" size={20} /></span><h2 className="text-lg font-semibold text-base-content">درباره این ملک</h2></div>
            <div className="prose-content mt-5" dangerouslySetInnerHTML={{ __html: renderStoredRichContent(p.description) }} />
          </div>

          {/* Media (Photos, Videos, Tour, Floor plan, 3D, Brochure) */}
          <MediaTabs
            images={images}
            videos={p.videos ?? []}
            virtualTourUrl={p.virtualTourUrl}
            floorPlanUrl={p.floorPlanUrl}
            threeDModelUrl={p.threeDModelUrl}
            brochureUrl={p.brochureUrl}
          />

          {/* Features (dynamic, grouped) */}
          {featureRows.length > 0 ? (
            <div className="rounded-box shadow-md bg-base-100 p-6">
              <h2 className="flex items-center gap-2 text-lg font-medium text-base-content"><Icon name="Sparkles" size={20} className="text-primary" />امکانات ملک</h2>
              <div className="mt-4 space-y-5">
                {Object.entries(featureGroups).map(([groupName, items]) => (
                  <div key={groupName}>
                    <div className="mb-2 text-xs font-medium text-base-content/60">{groupName}</div>
                    <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                      {items.map((f) => (
                        <div key={f.key} className="flex items-center gap-2 rounded-field border border-primary/30 bg-primary/10 px-3 py-2 text-xs font-medium text-primary">
                          <Icon name="TickCircle" size={16} className="shrink-0 text-success" />
                          {f.label}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {/* Location */}
          {p.lat && p.lng ? (
            <div className="rounded-box shadow-md bg-base-100 p-6">
              <h2 className="text-lg font-medium text-base-content">موقعیت روی نقشه</h2>
              <p className="mt-1 text-xs text-base-content/60">{p.address}</p>
              <div className="mt-4 aspect-video overflow-hidden rounded-box border border-base-300">
                <iframe
                  title="نقشه"
                  className="h-full w-full"
                  loading="lazy"
                  src={`https://www.openstreetmap.org/export/embed.html?bbox=${p.lng - 0.01},${p.lat - 0.01},${p.lng + 0.01},${p.lat + 0.01}&layer=mapnik&marker=${p.lat},${p.lng}`}
                />
              </div>
            </div>
          ) : null}

          {/* Smart price evaluation */}
          <SmartPrice
            currentPrice={p.price}
            suggestedTotal={displaySuggestedTotal}
            suggestedPerMeter={displaySuggestedPerMeter}
            minPerMeter={smartPriceStats.min}
            maxPerMeter={smartPriceStats.max}
            samples={smartPriceStats.samples}
            area={p.area}
            manualOverride={p.manualPriceOverride}
          />

          <section aria-label="نمودار قیمت منطقه">{chart.length > 0 ? <PriceChart data={chart} /> : <div className="rounded-box shadow-md bg-base-100 p-6"><h2 className="font-semibold text-base-content">نمودار قیمت منطقه</h2><p className="mt-2 text-sm leading-7 text-base-content/60">داده کافی برای نمایش روند قیمت این منطقه موجود نیست.</p></div>}</section>

        </main>

        {/* Sidebar */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:self-start" aria-label="قیمت و ارتباط با ثبت‌کننده">
          <div className="overflow-hidden rounded-box bg-base-100 shadow-md">
            <div className="bg-primary p-6 text-white">
              <div className="text-xs font-medium text-white/80">قیمت پیشنهادی فروشنده</div>
              <div className="mt-2 text-xl font-semibold leading-9 font-num">{priceLabel}</div>
              {p.pricePerMeter && (cat.dealType === "sale" || cat.dealType === "preSale") ? <div className="mt-1 text-xs text-white/80">هر متر {formatPrice(p.pricePerMeter)}</div> : null}
            </div>
            <div className="space-y-2 p-4">
              {isPreview ? <p className="text-sm leading-7 text-warning">راه‌های تماس و ثبت علاقه‌مندی پس از انتشار آگهی فعال می‌شود.</p> : <>
                <a href={`tel:${row.agency?.phone ?? "02100000000"}`} className="btn btn-primary btn-lg w-full"><Icon name="Call" size={18} color="white" /> تماس با ثبت‌کننده</a>
                <ChatDrawer propertyId={p.id} propertyTitle={p.title} />
                <div className="grid grid-cols-2 gap-2 pt-1"><FavoriteToggle propertyId={p.id} /><PrintButton /></div>
              </>}
            </div>
          </div>
          {!isPreview ? (
            <div className="rounded-box bg-base-100 p-5 shadow-md">
              <div className="mb-3 text-xs font-medium text-base-content">این آگهی چه چیزی را نشان می‌دهد؟</div>
              <ul className="space-y-2 text-xs leading-6 text-base-content/75">
                <li className="flex items-start gap-2"><Icon name={p.isVerified ? "TickCircle" : "CloseCircle"} size={15} className={`mt-1 shrink-0 ${p.isVerified ? "text-success" : "text-base-content/40"}`} /><span>{p.isVerified ? "تأیید شده: مشخصات این آگهی توسط تیم املاک‌یاب بررسی و تأیید شده است." : "این آگهی هنوز تأیید ویژهٔ تیم املاک‌یاب را ندارد؛ مشخصات را با ثبت‌کننده تطبیق دهید."}</span></li>
                <li className="flex items-start gap-2"><Icon name={row.agency ? "TickCircle" : "User"} size={15} className={`mt-1 shrink-0 ${row.agency ? "text-success" : "text-base-content/60"}`} /><span>{row.agency ? "ثبت‌کنندهٔ این آگهی یک آژانس است؛ نظرات و امتیاز آژانس را در صفحهٔ آن ببینید." : "این آگهی توسط مالک شخصی ثبت شده است."}</span></li>
              </ul>
              <Link href="/faq" className="mt-3 inline-block text-xs font-medium text-primary hover:underline">پرسش‌های متداول دربارهٔ تأیید آگهی‌ها</Link>
            </div>
          ) : null}
          {!isPreview && cat.dealType !== "daily" && p.userId !== currentUser?.id ? (
            <ViewingRequest propertyId={p.id} loggedIn={Boolean(currentUser)} loginHref={`/login?next=${encodeURIComponent(propertyHref(p.slug))}`} />
          ) : null}
          {row.agency ? (
            <div className="rounded-box shadow-md bg-base-100 p-5">
              <div className="mb-3 text-xs font-medium text-base-content/60">ثبت کننده آگهی</div>
              <Link href={`/agencies/${row.agency.slug}`} className="flex items-center gap-3">
                <div className="h-14 w-14 overflow-hidden rounded-full bg-base-200">
                  {row.agency.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={row.agency.logoUrl} alt={row.agency.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="grid h-full w-full place-items-center text-base-content/65"><Icon name="Buildings2" size={24} /></div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium text-base-content">{row.agency.name}</div>
                  <div className="mt-1 flex items-center gap-1 text-xs text-base-content/60"><Icon name="Star1" size={13} className="text-warning" />{toFa(row.agency.rating.toFixed(1))} ({toFa(row.agency.reviewsCount)} نظر)</div>
                </div>
              </Link>
            </div>
          ) : null}

          {!isPreview && cat.dealType === "daily" && p.dailyPrice ? (
              <BookingWidget
              propertyId={p.id}
              pricePerNight={p.dailyPrice}
              options={{
                askGuestCount: p.askGuestCount ?? true,
                askCarCount: p.askCarCount ?? false,
                maxGuests: p.maxGuests,
                maxCars: p.maxCars,
              }}
              />
          ) : null}

          {!isPreview ? <ShareBar url={`${SITE_URL}${propertyHref(p.slug)}`} title={p.title} /> : null}

          {!isPreview ? <div className="rounded-box shadow-md bg-base-100 p-4"><AddToCaseFileButton propertyId={p.id} /><div className="mt-2"><ReportButton propertyId={p.id} /></div></div> : null}
        </aside>
        <section className="min-w-0 space-y-6 lg:col-start-1 lg:row-start-2">
          {/* Reviews (only for daily rentals) */}
          {!isPreview && cat.dealType === "daily" ? <PropertyReviews propertyId={p.id} canReview={canReview} currentUserName={currentUser?.name} /> : null}

          {/* Related */}
          {related.length > 0 ? (
            <div>
              <h2 className="mb-4 text-lg font-medium text-base-content">آگهی‌های مشابه</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-2">
                {related.map((rp) => (
                  <PropertyCard key={rp.id} p={rp} />
                ))}
              </div>
            </div>
          ) : null}
        </section>
      </div>
      </div>
      </div>
    </>
  );
}

function StayFact({ label, value }: { label: string; value: string }) {
  return <div className="rounded-box bg-base-200/60 px-3 py-4 text-center"><div className="text-xs font-medium text-base-content/60">{label}</div><div className="mt-1 text-sm font-semibold text-base-content">{value}</div></div>;
}

function PreviewNotice({ status, expired }: { status: string; expired: boolean }) {
  const labels: Record<string, string> = {
    draft: "پیش‌نویس",
    pending: "در انتظار تأیید",
    rejected: "رد شده",
    archived: "آرشیو شده",
    expired: "منقضی شده",
  };
  const statusLabel = expired ? "اعتبار آگهی پایان یافته" : labels[status] ?? status;
  return (
    <div role="status" className="mb-5 rounded-box border border-warning/30 bg-warning/10 px-4 py-3 text-sm leading-7 text-warning">
      این پیش‌نمایش فقط برای مالک آگهی و مدیر قابل مشاهده است. وضعیت آگهی: <strong>{statusLabel}</strong>. تا زمان انتشار، رزرو و ارتباط عمومی غیرفعال است.
    </div>
  );
}

function Badge({ icon, label, className }: { icon: IconName; label: string; className: string }) {
  return <span className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium ${className}`}><Icon name={icon} size={13} />{label}</span>;
}

function Spec({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <div className="group rounded-box bg-base-200/60 p-4">
      <span className="grid h-9 w-9 place-items-center rounded-box bg-base-100 text-primary shadow-sm"><Icon name={icon} size={18} /></span>
      <div className="mt-3 text-2xs font-medium text-base-content/65">{label}</div>
      <div className="mt-0.5 text-sm font-semibold text-base-content">{value}</div>
    </div>
  );
}
