import { PageHeader } from "@/components/ui";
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
        <PageHeader title="آگهی‌های آژانس" icon="House2" subtitle={`${toFa(rows.length)} آگهی`} />
        <Link href="/submit" className="btn btn-primary">
          <Icon name="Add" size={16} color="white" />
          ثبت آگهی جدید
        </Link>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-box border border-dashed border-base-300 bg-base-100 p-12 text-center">
          <Icon name="House2" size={56} color="#cbd5e1" />
          <div className="mt-4 font-medium text-base-content">آگهی‌ای ثبت نشده</div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {rows.map(({ p, catName, cityName }) => (
            <Link key={p.id} href={propertyHref(p.slug)} className="overflow-hidden rounded-box shadow-md bg-base-100 transition ">
              <div className="relative aspect-video bg-base-200">
                {p.coverImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.coverImage} alt="" className="h-full w-full object-cover" />
                ) : null}
              </div>
              <div className="p-4">
                <div className="text-2xs text-base-content/60">{catName} • {cityName ?? "—"}</div>
                <div className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm font-medium text-base-content">{p.title}</div>
                <div className="mt-2 font-medium text-base-content font-num">{formatPrice(p.price)}</div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
