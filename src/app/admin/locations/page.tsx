import { db } from "@/db";
import { cities, neighborhoods, properties, provinces } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { formatPrice, toFa } from "@/lib/format";
import { Card, PageHeader, TD, TH, Table } from "../_ui";
import LocationsClient from "./LocationsClient";

export const dynamic = "force-dynamic";

export default async function LocationsAdminPage() {
  const provs = await db
    .select({
      id: provinces.id, slug: provinces.slug, name: provinces.name,
      citiesCount: sql<number>`(select count(*)::int from cities where province_id = ${provinces.id})`,
      propsCount: sql<number>`(select count(*)::int from properties where province_id = ${provinces.id})`,
    })
    .from(provinces)
    .orderBy(provinces.name);

  const cts = await db
    .select({
      id: cities.id, slug: cities.slug, name: cities.name, provinceId: cities.provinceId, provinceName: provinces.name,
      neighs: sql<number>`(select count(*)::int from neighborhoods where city_id = ${cities.id})`,
      propsCount: sql<number>`(select count(*)::int from properties where city_id = ${cities.id})`,
    })
    .from(cities)
    .innerJoin(provinces, eq(cities.provinceId, provinces.id))
    .orderBy(cities.name);

  const neighs = await db
    .select({
      id: neighborhoods.id, slug: neighborhoods.slug, name: neighborhoods.name,
      cityId: neighborhoods.cityId, cityName: cities.name,
      avgPrice: neighborhoods.avgPrice,
    })
    .from(neighborhoods)
    .innerJoin(cities, eq(neighborhoods.cityId, cities.id))
    .orderBy(neighborhoods.name)
    .limit(300);

  void properties;

  return (
    <div className="space-y-6">
      <PageHeader title="مدیریت شهرها و مناطق" icon="Map1" subtitle={`${toFa(provs.length)} استان، ${toFa(cts.length)} شهر، ${toFa(neighs.length)} محله`} />

      <LocationsClient provinces={provs.map((p) => ({ id: p.id, name: p.name, slug: p.slug }))} cities={cts.map((c) => ({ id: c.id, name: c.name, slug: c.slug, provinceId: c.provinceId, provinceName: c.provinceName }))} />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="mb-3 font-medium text-base-content">استان‌ها ({toFa(provs.length)})</div>
          <Table
            head={<tr><TH>#</TH><TH>نام</TH><TH>شهرها</TH><TH>آگهی‌ها</TH></tr>}
          >
            {provs.map((p) => (
              <tr key={p.id} className="hover:bg-base-200/60">
                <TD className="font-num">{toFa(p.id)}</TD>
                <TD className="font-medium text-base-content">{p.name}</TD>
                <TD className="font-num text-base-content/70">{toFa(p.citiesCount)}</TD>
                <TD className="font-num text-primary">{toFa(p.propsCount)}</TD>
              </tr>
            ))}
          </Table>
        </Card>

        <Card>
          <div className="mb-3 font-medium text-base-content">شهرها ({toFa(cts.length)})</div>
          <div className="max-h-[500px] overflow-y-auto">
            <Table
              head={<tr><TH>نام</TH><TH>استان</TH><TH>مناطق</TH><TH>آگهی‌ها</TH></tr>}
            >
              {cts.map((c) => (
                <tr key={c.id}>
                  <TD className="font-medium text-base-content">{c.name}</TD>
                  <TD className="text-base-content/70">{c.provinceName}</TD>
                  <TD className="font-num text-base-content/70">{toFa(c.neighs)}</TD>
                  <TD className="font-num text-primary">{toFa(c.propsCount)}</TD>
                </tr>
              ))}
            </Table>
          </div>
        </Card>
      </div>

      <Card>
        <div className="mb-3 font-medium text-base-content">محله‌ها ({toFa(neighs.length)}) — قیمت‌گذاری منطقه‌ای</div>
        <div className="max-h-[500px] overflow-y-auto">
          <Table
            head={<tr><TH>نام محله</TH><TH>شهر</TH><TH>میانگین قیمت هر متر</TH></tr>}
          >
            {neighs.map((n) => (
              <tr key={n.id} className="hover:bg-base-200/60">
                <TD className="font-medium text-base-content">{n.name}</TD>
                <TD className="text-base-content/70">{n.cityName}</TD>
                <TD className="font-medium text-base-content font-num">{formatPrice(n.avgPrice)}</TD>
              </tr>
            ))}
          </Table>
        </div>
      </Card>
    </div>
  );
}
