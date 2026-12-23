import { and, asc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { agencies, cities, provinces, users } from "@/db/schema";
import { Card, PageHeader } from "../../_ui";
import AgencyCreateForm from "../AgencyCreateForm";

export const dynamic = "force-dynamic";

export default async function NewAgencyAdminPage() {
  const [cityRows, owners] = await Promise.all([
    db.select({ id: cities.id, name: cities.name, provinceName: provinces.name })
      .from(cities).leftJoin(provinces, eq(cities.provinceId, provinces.id)).orderBy(asc(cities.name)),
    db.select({ id: users.id, name: users.name, phone: users.phone })
      .from(users).leftJoin(agencies, eq(agencies.ownerId, users.id))
      .where(and(eq(users.role, "agency"), isNull(agencies.id))).orderBy(asc(users.name)),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader title="افزودن آژانس جدید" subtitle="اطلاعات پایه و حساب مدیر آژانس را ثبت کنید." />
      <Card>
        {cityRows.length === 0 && <p className="mb-4 rounded-box bg-warning/10 p-3 text-sm text-warning">ابتدا شهرها را در بخش موقعیت‌ها ثبت کنید.</p>}
        <AgencyCreateForm cities={cityRows.map((city) => ({ ...city, provinceName: city.provinceName ?? "" }))} owners={owners} />
      </Card>
    </div>
  );
}

