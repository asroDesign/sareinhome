import Link from "next/link";
import { db } from "@/db";
import { agencies, packages, properties } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { toFa } from "@/lib/format";
import { Icon } from "@/components/Icon";
import { Card, PageHeader, TD, TH, Table } from "../_ui";
import AgencyActions from "./AgencyActions";
import AgencySubscription from "./AgencySubscription";

export const dynamic = "force-dynamic";

export default async function AgenciesAdminPage() {
  const [list, pkgs] = await Promise.all([
    db.select({
      id: agencies.id, slug: agencies.slug, name: agencies.name, city: agencies.city,
      phone: agencies.phone, rating: agencies.rating, reviewsCount: agencies.reviewsCount,
      listingsCount: agencies.listingsCount, logo: agencies.logoUrl,
      subscriptionActive: agencies.subscriptionActive,
      subscriptionExpiresAt: agencies.subscriptionExpiresAt,
      actualCount: sql<number>`(select count(*)::int from properties where agency_id = ${agencies.id})`,
    }).from(agencies).orderBy(desc(agencies.createdAt)),
    db.select({ id: packages.id, name: packages.name, durationDays: packages.durationDays, price: packages.price, taxPercent: packages.taxPercent, discountPercent: packages.discountPercent }).from(packages).where(eq(packages.isActive, true)),
  ]);

  void eq; void properties;

  return (
    <div className="space-y-6">
      <PageHeader title="مدیریت آژانس‌های املاک" subtitle={`${toFa(list.length)} آژانس فعال`} action={{ href: "/admin/agencies/new", label: "افزودن آژانس" }} />
      <Card>
        <Table
          head={<tr><TH>#</TH><TH>آژانس</TH><TH>شهر</TH><TH>تلفن</TH><TH>آگهی‌ها</TH><TH>اشتراک</TH><TH>عملیات</TH></tr>}
        >
          {list.map((a) => (
            <tr key={a.id} className="hover:bg-base-200/60">
              <TD className="font-num text-base-content/60">{toFa(a.id)}</TD>
              <TD>
                <div className="flex items-center gap-2">
                  {a.logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={a.logo} alt="" className="h-8 w-8 rounded-full object-cover" />
                  ) : (
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-base-200 text-primary"><Icon name="Buildings2" size={16} /></span>
                  )}
                  <div>
                    <Link href={`/agencies/${a.slug}`} className="font-bold text-base-content hover:text-success">{a.name}</Link>
                    <div className="text-[10px] text-base-content/60 font-mono">{a.slug}</div>
                    <div className="inline-flex items-center gap-1 text-[10px] text-warning"><Icon name="Star1" size={11} /> {toFa(a.rating.toFixed(1))} ({toFa(a.reviewsCount)})</div>
                  </div>
                </div>
              </TD>
              <TD className="text-base-content/70">{a.city}</TD>
              <TD className="font-mono text-xs text-base-content/70">{a.phone}</TD>
              <TD className="font-num text-success">{toFa(a.actualCount)}</TD>
              <TD>
                <AgencySubscription id={a.id} active={a.subscriptionActive} expiresAt={a.subscriptionExpiresAt} packages={pkgs} />
              </TD>
              <TD><AgencyActions id={a.id} /></TD>
            </tr>
          ))}
        </Table>
      </Card>
    </div>
  );
}
