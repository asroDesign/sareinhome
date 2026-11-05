import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/db";
import { agencies, reviews, properties, categories, cities, neighborhoods } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { PropertyCard } from "@/components/PropertyCard";
import { ShareBar } from "@/components/PropertyExtras";
import { toFa } from "@/lib/format";
import { SITE_URL } from "@/lib/constants";
import { getSessionUser } from "@/lib/auth";
import AgencyTicketButton from "./AgencyTicketButton";
import { Icon, type IconProps } from "@/components/Icon";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const [a] = await db.select().from(agencies).where(eq(agencies.slug, slug)).limit(1);
  if (!a) return { title: "آژانس یافت نشد" };
  return {
    title: `${a.name} — آژانس املاک`,
    description: a.about ?? undefined,
    alternates: { canonical: `${SITE_URL}/agencies/${a.slug}` },
    openGraph: { title: a.name, description: a.about ?? undefined, images: a.coverUrl ? [a.coverUrl] : [] },
  };
}

export default async function AgencyDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [a] = await db.select().from(agencies).where(eq(agencies.slug, slug)).limit(1);
  if (!a) notFound();
  const viewer = await getSessionUser();

  const [reviewList, agencyProps] = await Promise.all([
    db.select().from(reviews).where(eq(reviews.agencyId, a.id)).orderBy(desc(reviews.createdAt)).limit(20),
    db
      .select({
        id: properties.id, slug: properties.slug, title: properties.title,
        coverImage: properties.coverImage, price: properties.price,
        rentPrice: properties.rentPrice, mortgagePrice: properties.mortgagePrice,
        dailyPrice: properties.dailyPrice, area: properties.area, rooms: properties.rooms,
        isFeatured: properties.isFeatured, isUrgent: properties.isUrgent,
        isVerified: properties.isVerified, hasTour: properties.hasTour,
        publishedAt: properties.publishedAt, cityName: cities.name,
        neighborhoodName: neighborhoods.name, categoryName: categories.name,
        dealType: categories.dealType,
      })
      .from(properties)
      .leftJoin(cities, eq(properties.cityId, cities.id))
      .leftJoin(neighborhoods, eq(properties.neighborhoodId, neighborhoods.id))
      .innerJoin(categories, eq(properties.categoryId, categories.id))
      .where(eq(properties.agencyId, a.id))
      .orderBy(desc(properties.publishedAt))
      .limit(24),
  ]);

  // Deal-type breakdown for the tabs
  const dealBreakdown = agencyProps.reduce<Record<string, number>>((acc, p) => {
    const k = p.dealType ?? "other";
    acc[k] = (acc[k] ?? 0) + 1;
    return acc;
  }, {});
  const totalListings = agencyProps.length;

  const isSubActive = a.subscriptionActive && (!a.subscriptionExpiresAt || new Date(a.subscriptionExpiresAt) > new Date());

  const localBusinessLd = {
    "@context": "https://schema.org",
    "@type": "RealEstateAgent",
    name: a.name,
    description: a.about,
    image: a.logoUrl,
    address: {
      "@type": "PostalAddress",
      streetAddress: a.address, addressLocality: a.city,
      addressRegion: a.province, addressCountry: "IR",
    },
    telephone: a.phone,
    geo: a.lat && a.lng ? { "@type": "GeoCoordinates", latitude: a.lat, longitude: a.lng } : undefined,
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: a.rating, reviewCount: a.reviewsCount,
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessLd) }} />

      {/* ─── Hero cover ───────────────────────────────────────── */}
      <section className="relative h-[280px] overflow-hidden bg-gradient-to-l from-emerald-600 to-teal-700 md:h-[360px]">
        {a.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={a.coverUrl} alt={a.name} className="absolute inset-0 h-full w-full object-cover opacity-40" />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/40 to-transparent"></div>

        {/* Floating info card */}
        <div className="absolute inset-x-0 bottom-0">
          <div className="mx-auto max-w-6xl px-4">
            <div className="flex items-end gap-4 pb-4">
              <div className="grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-2xl border-4 border-white bg-white shadow-xl md:h-32 md:w-32">
                {a.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={a.logoUrl} alt={a.name} className="h-full w-full object-cover" />
                ) : (
                  <div className="grid h-full w-full place-items-center text-slate-400"><Icon name="Buildings2" size={42} /></div>
                )}
              </div>
              <div className="mb-2 min-w-0 flex-1 text-white">
                <div className="mb-2 flex flex-wrap gap-2">
                  {isSubActive ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-3 py-1 text-[11px] font-bold shadow-md backdrop-blur"><Icon name="TickCircle" size={13} /> آژانس فعال</span>
                  ) : (
                    <span className="rounded-full bg-slate-500/90 px-3 py-1 text-[11px] font-bold shadow-md backdrop-blur">آژانس ثبت شده</span>
                  )}
                  {a.rating >= 4.5 ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/90 px-3 py-1 text-[11px] font-bold shadow-md backdrop-blur"><Icon name="Star1" size={13} /> برتر</span>
                  ) : null}
                </div>
                <h1 className="text-2xl font-extrabold md:text-3xl">{a.name}</h1>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-white/90">
                  <span className="flex items-center gap-1"><Icon name="MapPin" size={13} /> {a.city}، {a.province}</span>
                  <span className="flex items-center gap-1"><Icon name="Star1" size={13} /> {toFa(a.rating.toFixed(1))} ({toFa(a.reviewsCount)} نظر)</span>
                  <span className="flex items-center gap-1"><Icon name="House2" size={13} /> {toFa(totalListings)} آگهی فعال</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4">
        {/* ─── Action bar ─────────────────────────────────────── */}
        <div className="-mt-2 mb-6 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <a href={`tel:${a.phone}`} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700 md:flex-none md:px-6">
            <Icon name="Call" size={16} /> نمایش شماره
          </a>
          <AgencyTicketButton agencyId={a.id} agencySlug={a.slug} isVerified={Boolean(viewer?.isVerified)} isOwner={viewer?.id === a.ownerId} />
          {a.lat && a.lng ? (
            <a href={`https://www.openstreetmap.org/?mlat=${a.lat}&mlon=${a.lng}#map=17/${a.lat}/${a.lng}`} target="_blank" rel="noopener noreferrer" className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 md:flex-none md:px-6">
              <Icon name="Map1" size={16} /> مسیریابی
            </a>
          ) : null}
        </div>

        {/* ─── Stats row ──────────────────────────────────────── */}
        <div className="mb-6 grid gap-3 md:grid-cols-4">
          <StatChip icon="House2" label="آگهی‌های فعال" value={toFa(totalListings)} color="from-emerald-500 to-teal-600" />
          <StatChip icon="Star1" label="امتیاز کاربران" value={`${toFa(a.rating.toFixed(1))}/۵`} color="from-amber-500 to-orange-600" />
          <StatChip icon="Messages2" label="تعداد نظرات" value={toFa(a.reviewsCount)} color="from-indigo-500 to-purple-600" />
          <StatChip icon="Clock" label="ساعات کاری" value={a.workingHours ?? "—"} color="from-cyan-500 to-blue-600" small />
        </div>

        {/* ─── Two-column layout ──────────────────────────────── */}
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-6">
            {a.about ? (
              <div className="rounded-3xl border border-slate-200 bg-white p-6">
                <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-slate-900">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-50 text-emerald-700"><Icon name="InfoCircle" size={17} /></span>
                  درباره ما
                </h2>
                <p className="text-sm leading-8 text-slate-700">{a.about}</p>
              </div>
            ) : null}

            {/* Deal-type tabs */}
            {Object.keys(dealBreakdown).length > 0 ? (
              <div className="rounded-3xl border border-slate-200 bg-white p-2">
                <div className="flex flex-wrap gap-1">
                  {Object.entries(dealBreakdown).map(([k, c]) => (
                    <span key={k} className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700">
                      {dealLabel(k)} ({toFa(c)})
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            <div>
              <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-slate-900">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-50 text-emerald-700"><Icon name="House2" size={17} /></span>
                آگهی‌های آژانس ({toFa(totalListings)})
              </h2>
              {agencyProps.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-16 text-center">
                  <div className="text-base-content/35"><Icon name="Inbox" size={42} /></div>
                  <div className="mt-4 font-bold text-slate-800">هنوز آگهی‌ای ثبت نشده</div>
                  <div className="mt-1 text-xs text-slate-500">بزودی آگهی‌های جدید منتشر خواهد شد</div>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {agencyProps.map((p) => (
                    <PropertyCard key={p.id} p={p} />
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6">
              <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-slate-900">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-amber-50 text-amber-700"><Icon name="Messages2" size={17} /></span>
                نظرات کاربران ({toFa(reviewList.length)})
              </h2>
              {reviewList.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                  هنوز نظری ثبت نشده — اولین نفر باشید!
                </div>
              ) : (
                <div className="space-y-3">
                  {reviewList.map((r) => (
                    <div key={r.id} className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-xs font-bold text-white">{r.authorName[0]}</div>
                          <div className="font-bold text-slate-900">{r.authorName}</div>
                        </div>
                        <div aria-label={`امتیاز ${toFa(r.rating)} از ۵`} className="flex text-amber-500">
                          {Array.from({ length: 5 }, (_, i) => <Icon key={i} name="Star1" size={14} variant={i < r.rating ? "Bold" : "Linear"} />)}
                        </div>
                      </div>
                      <p className="mt-3 text-sm leading-7 text-slate-600">{r.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <aside className="space-y-4">
            <div className="rounded-3xl border border-slate-200 bg-white p-5">
              <div className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
                <Icon name="Call" size={17} /> اطلاعات تماس
              </div>
              <ul className="space-y-3 text-xs text-slate-600">
                <li className="flex items-start gap-2">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-700"><Icon name="Sms" size={16} /></span>
                  <div>
                    <div className="text-[10px] text-slate-400">تلفن</div>
                    <a href={`tel:${a.phone}`} className="font-num font-bold text-slate-800 hover:text-emerald-700">{a.phone}</a>
                  </div>
                </li>
                <li className="flex items-start gap-2">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-700"><Icon name="MapPin" size={16} /></span>
                  <div>
                    <div className="text-[10px] text-slate-400">آدرس</div>
                    <div className="font-bold text-slate-800">{a.address}</div>
                  </div>
                </li>
                <li className="flex items-start gap-2">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-amber-50 text-amber-700"><Icon name="Clock" size={16} /></span>
                  <div>
                    <div className="text-[10px] text-slate-400">ساعات کاری</div>
                    <div className="font-bold text-slate-800">{a.workingHours ?? "—"}</div>
                  </div>
                </li>
              </ul>
            </div>

            {a.social && Object.keys(a.social).length > 0 ? (
              <div className="rounded-3xl border border-slate-200 bg-white p-5">
                <div className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Icon name="Global" size={17} /> شبکه‌های اجتماعی
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(a.social).map(([k, v]) => (
                    <div key={k} className="flex items-center gap-2 rounded-lg border border-slate-100 p-2 text-xs">
                      <span className="grid h-6 w-6 place-items-center rounded-md bg-emerald-50 text-[10px] font-bold text-emerald-700 uppercase">{k[0]}</span>
                      <span className="line-clamp-1 font-mono text-slate-700">{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {a.lat && a.lng ? (
              <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white">
                <div className="aspect-[4/3]">
                  <iframe
                    title="نقشه آژانس"
                    className="h-full w-full"
                    loading="lazy"
                    src={`https://www.openstreetmap.org/export/embed.html?bbox=${a.lng - 0.008},${a.lat - 0.008},${a.lng + 0.008},${a.lat + 0.008}&layer=mapnik&marker=${a.lat},${a.lng}`}
                  />
                </div>
                <div className="border-t border-slate-100 p-3 text-xs">
                  <Link href="/map" className="inline-flex items-center gap-1 font-bold text-emerald-700 hover:underline"><Icon name="Map1" size={14} /> مشاهده روی نقشه کامل <Icon name="ArrowLeft2" size={13} /></Link>
                </div>
              </div>
            ) : null}

            <ShareBar url={`${SITE_URL}/agencies/${a.slug}`} title={a.name} />
          </aside>
        </div>
      </div>
    </>
  );
}

function StatChip({ icon, label, value, color, small }: { icon: IconProps["name"]; label: string; value: string; color: string; small?: boolean }) {
  return (
    <div className={`rounded-2xl bg-gradient-to-br ${color} p-4 text-white shadow-sm`}>
      <div className="flex items-center gap-2 text-lg"><Icon name={icon} size={20} /></div>
      <div className="mt-2 text-xs opacity-85">{label}</div>
      <div className={`mt-1 font-num font-extrabold ${small ? "text-xs" : "text-lg"}`}>{value}</div>
    </div>
  );
}

function dealLabel(t: string) {
  const m: Record<string, string> = {
    sale: "فروش", rent: "اجاره", mortgage: "رهن کامل",
    daily: "روزانه", preSale: "پیش‌فروش",
  };
  return m[t] ?? t;
}
