import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { agencies, cities, provinces, users } from "@/db/schema";
import { Card, PageHeader } from "../../../_ui";
import AgencyCreateForm from "../../AgencyCreateForm";

export const dynamic = "force-dynamic";

export default async function EditAgencyAdminPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id < 1) notFound();
  const [agency] = await db.select().from(agencies).where(eq(agencies.id, id)).limit(1);
  if (!agency) notFound();

  const [cityRows, owners] = await Promise.all([
    db.select({ id: cities.id, name: cities.name, provinceName: provinces.name })
      .from(cities).leftJoin(provinces, eq(cities.provinceId, provinces.id)).orderBy(asc(cities.name)),
    db.select({ id: users.id, name: users.name, phone: users.phone }).from(users)
      .where(eq(users.role, "agency")).orderBy(asc(users.name)),
  ]);
  const city = cityRows.find((row) => row.name === agency.city && (row.provinceName ?? null) === (agency.province ?? null));

  return (
    <div className="space-y-6">
      <PageHeader title={`ویرایش آژانس: ${agency.name}`} subtitle="اطلاعات صفحهٔ عمومی و حساب مدیر آژانس را ویرایش کنید." />
      <Card>
        <AgencyCreateForm
          cities={cityRows.map((row) => ({ ...row, provinceName: row.provinceName ?? "" }))}
          owners={owners}
          initialAgency={{
            id: agency.id,
            name: agency.name,
            slug: agency.slug,
            cityId: city?.id ?? 0,
            phone: agency.phone,
            address: agency.address,
            about: agency.about,
            ownerId: agency.ownerId,
          }}
        />
      </Card>
    </div>
  );
}
