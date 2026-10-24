import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { agencies, categories, cities, provinces, users } from "@/db/schema";
import { PageHeader } from "../../_ui";
import PropertyCreateForm from "./PropertyCreateForm";

export const dynamic = "force-dynamic";

export default async function NewPropertyAdminPage() {
  const [categoryRows, cityRows, agencyRows, ownerRows] = await Promise.all([
    db.select({ id: categories.id, name: categories.name, dealType: categories.dealType }).from(categories).orderBy(asc(categories.name)),
    db.select({ id: cities.id, name: cities.name, provinceName: provinces.name })
      .from(cities).leftJoin(provinces, eq(cities.provinceId, provinces.id)).orderBy(asc(cities.name)),
    db.select({ id: agencies.id, name: agencies.name, ownerId: agencies.ownerId }).from(agencies).orderBy(asc(agencies.name)),
    db.select({ id: users.id, name: users.name, phone: users.phone }).from(users).orderBy(asc(users.name)),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader title="افزودن آگهی جدید" subtitle="اطلاعات ملک را ثبت و وضعیت انتشار را مشخص کنید." />
      <PropertyCreateForm
        categories={categoryRows}
        cities={cityRows.map((city) => ({ ...city, provinceName: city.provinceName ?? "" }))}
        agencies={agencyRows}
        owners={ownerRows}
      />
    </div>
  );
}

