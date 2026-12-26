import type { Metadata } from "next";
import { listCities, listProperties } from "@/lib/queries";
import MapView from "./MapView";
import { SITE_URL } from "@/lib/constants";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "نقشه املاک ایران",
  description:
    "تمام آگهی‌های خرید، فروش، رهن، اجاره و رزرو روزانه املاک را روی نقشه هوشمند املاک‌یاب مشاهده و فیلتر کنید.",
  alternates: { canonical: `${SITE_URL}/map` },
};

export default async function MapPage() {
  const [{ items }, cities] = await Promise.all([listProperties({ limit: 300, sort: "recent" }), listCities()]);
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

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-4">
        <h1 className="ds-title text-base-content">نقشه املاک</h1>
        <p className="mt-1 text-sm text-base-content/60">مشاهده تمام آگهی‌ها روی نقشه — با کلیک روی هر پین جزئیات را ببینید.</p>
      </div>
      <MapView points={points} cities={cities.map((c) => ({ name: c.name, slug: c.slug, provinceName: c.provinceName }))} />
    </div>
  );
}
