import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/db";
import { categories, cities, favorites, neighborhoods, properties } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { PropertyCard } from "@/components/PropertyCard";
import { getSessionUser } from "@/lib/auth";
import { Icon } from "@/components/Icon";
import { toFa } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "علاقه‌مندی‌های من", robots: { index: false } };

export default async function FavoritesPage() {
  const user = (await getSessionUser())!;
  const rows = await db
    .select({
      id: properties.id, slug: properties.slug, title: properties.title, coverImage: properties.coverImage,
      price: properties.price, rentPrice: properties.rentPrice, mortgagePrice: properties.mortgagePrice,
      dailyPrice: properties.dailyPrice, area: properties.area, rooms: properties.rooms,
      isFeatured: properties.isFeatured, isUrgent: properties.isUrgent, isVerified: properties.isVerified,
      hasTour: properties.hasTour, publishedAt: properties.publishedAt,
      cityName: cities.name, neighborhoodName: neighborhoods.name,
      categoryName: categories.name, dealType: categories.dealType,
    })
    .from(favorites)
    .innerJoin(properties, eq(favorites.propertyId, properties.id))
    .innerJoin(categories, eq(properties.categoryId, categories.id))
    .leftJoin(cities, eq(properties.cityId, cities.id))
    .leftJoin(neighborhoods, eq(properties.neighborhoodId, neighborhoods.id))
    .where(eq(favorites.userId, user.id))
    .orderBy(desc(favorites.createdAt));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-base-content">
          <Icon name="Heart" size={26} color="#e11d48" variant="Bold" />
          علاقه‌مندی‌های من
        </h1>
        <p className="mt-1 text-sm text-base-content/60">{toFa(rows.length)} آگهی ذخیره‌شده</p>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-base-300 bg-base-100 p-16 text-center">
          <Icon name="Heart" size={56} color="#cbd5e1" />
          <div className="mt-4 font-bold text-base-content">هنوز آگهی‌ای به علاقه‌مندی اضافه نکرده‌اید</div>
          <p className="mt-1 text-xs text-base-content/60">با کلیک روی آیکون قلب در هر آگهی، آن را ذخیره کنید</p>
          <Link href="/properties" className="mt-4 inline-block rounded-lg bg-success px-4 py-2 text-sm font-bold text-white">مشاهده آگهی‌ها</Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((p) => <PropertyCard key={p.id} p={p} />)}
        </div>
      )}
    </div>
  );
}
