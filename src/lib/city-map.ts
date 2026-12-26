// Map pins for a city or category page. Server-only: uses the database query layer.
import { listProperties } from "@/lib/queries";
import { listingPriceLabel } from "@/lib/listing-price";
import type { MapPin } from "@/components/map/ListingsMap";

export async function cityMapPins(filters: { citySlug: string; categorySlug?: string }): Promise<MapPin[]> {
  const { items } = await listProperties({ ...filters, sort: "recent", limit: 300 });
  return items
    .filter((p) => typeof p.lat === "number" && typeof p.lng === "number")
    .map((p) => ({
      id: p.id,
      slug: p.slug,
      title: p.title,
      lat: p.lat as number,
      lng: p.lng as number,
      label: listingPriceLabel(p),
    }));
}
