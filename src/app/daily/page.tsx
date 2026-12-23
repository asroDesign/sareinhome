import { PageHeader } from "@/components/ui";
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
        <PageHeader title="اجاره روزانه ویلا و اقامتگاه" icon="House2" subtitle="نقشه اقامتگاه‌های فعال + رزرو آنلاین با پرداخت امن." />
        <Link href="/inquiry" className="btn btn-primary">
          <Icon name="SearchNormal1" size={16} /> استعلام هوشمند رزرو
        </Link>
      </div>

      <MapView points={points} fixedDealType="daily" />

      <div className="mt-10">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-base-content">تازه‌ترین اقامتگاه‌ها</h2>
          <Link href="/properties?deal=daily" className="btn btn-secondary btn-outline btn-sm">
            همه <Icon name="ArrowLeft2" size={16} className="inline-block align-middle" />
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
