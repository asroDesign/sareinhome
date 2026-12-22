import Link from "next/link";
import { db } from "@/db";
import { agencies, categories, cities, properties } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { Icon } from "@/components/Icon";
import { formatPrice, toFa } from "@/lib/format";
import { propertyHref } from "@/lib/property-url";

export const dynamic = "force-dynamic";

export default async function AgencyListingsPage() {
  const user = (await getSessionUser())!;
  const [agency] = user.role === "admin"
    ? await db.select().from(agencies).limit(1)
    : await db.select().from(agencies).where(eq(agencies.ownerId, user.id)).limit(1);

  const rows = agency
    ? await db
        .select({ p: properties, catName: categories.name, cityName: cities.name })
        .from(properties)
        .innerJoin(categories, eq(properties.categoryId, categories.id))
        .leftJoin(cities, eq(properties.cityId, cities.id))
        .where(eq(properties.agencyId, agency.id))
        .orderBy(desc(properties.createdAt))
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-base-content">
            <Icon name="House2" size={26} color="#6366f1" variant="Bold" />
            آگهی‌های آژانس
          </h1>
          <p className="mt-1 text-sm text-base-content/60">{toFa(rows.length)} آگهی</p>
        </div>
        <Link href="/submit" className="flex items-center gap-2 rounded-xl bg-info px-4 py-2 text-sm font-bold text-white">
          <Icon name="Add" size={16} color="white" />
          ثبت آگهی جدید
        </Link>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-base-300 bg-base-100 p-12 text-center">
          <Icon name="House2" size={56} color="#cbd5e1" />
          <div className="mt-4 font-bold text-base-content">آگهی‌ای ثبت نشده</div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {rows.map(({ p, catName, cityName }) => (
            <Link key={p.id} href={propertyHref(p.slug)} className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 transition hover:shadow-md">
              <div className="relative aspect-video bg-base-200">
                {p.coverImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.coverImage} alt="" className="h-full w-full object-cover" />
                ) : null}
              </div>
              <div className="p-4">
                <div className="text-[10px] text-base-content/60">{catName} • {cityName ?? "—"}</div>
                <div className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm font-bold text-base-content">{p.title}</div>
                <div className="mt-2 font-bold text-success font-num">{formatPrice(p.price)}</div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
