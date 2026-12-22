import type { Metadata } from "next";
import { listProperties } from "@/lib/queries";
import MapView from "@/app/map/MapView";
import Link from "next/link";
import { SITE_URL } from "@/lib/constants";
import { PropertyCard } from "@/components/PropertyCard";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "اجاره روزانه ویلا و اقامتگاه",
  description:
    "رزرو آنلاین ویلا، سوئیت و اقامتگاه بومگردی در سراسر ایران روی نقشه — با پرداخت امن زرین‌پال و کیف پول اختصاصی.",
  alternates: { canonical: `${SITE_URL}/daily` },
};

export default async function Page() {
  const { items } = await listProperties({ deal: "daily", limit: 200 });
  const points = items
    .filter((p) => typeof p.lat === "number" && typeof p.lng === "number")
    .map((p) => ({
      id: p.id,
      slug: p.slug,
      title: p.title,
      lat: p.lat as number,
      lng: p.lng as number,
      coverImage: p.coverImage,
      price: p.price,
      rentPrice: p.rentPrice,
      mortgagePrice: p.mortgagePrice,
      dailyPrice: p.dailyPrice,
      area: p.area,
      rooms: p.rooms,
      cityName: p.cityName,
      neighborhoodName: p.neighborhoodName,
      categoryName: p.categoryName,
      dealType: p.dealType,
    }));
  const grid = items.slice(0, 8);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-base-content"><Icon name="House2" size={24} className="text-primary" /> اجاره روزانه ویلا و اقامتگاه</h1>
          <p className="mt-1 text-sm text-base-content/60">نقشه اقامتگاه‌های فعال + رزرو آنلاین با پرداخت امن.</p>
        </div>
        <Link href="/inquiry" className="rounded-xl bg-gradient-to-l from-warning to-accent px-4 py-2 text-sm font-bold text-white shadow-sm hover:shadow-md">
          <Icon name="SearchNormal1" size={16} /> استعلام هوشمند رزرو
        </Link>
      </div>

      <MapView points={points} fixedDealType="daily" />

      <div className="mt-10">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-base-content">تازه‌ترین اقامتگاه‌ها</h2>
          <Link href="/properties?deal=daily" className="rounded-lg border border-base-300 bg-base-100 px-3 py-1.5 text-xs font-semibold text-base-content hover:bg-base-200/60">
            همه ←
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {grid.map((p) => (
            <PropertyCard key={p.id} p={p} />
          ))}
        </div>
      </div>
    </div>
  );
}
