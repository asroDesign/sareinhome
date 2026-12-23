import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/db";
import { categories, cities, inquiries, properties } from "@/db/schema";
import { and, desc, eq, inArray } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { Icon } from "@/components/Icon";
import { formatPrice, toFa } from "@/lib/format";
import { formatJalali } from "@/lib/jalali";
import { PageHeader } from "@/components/ui";
import { InquiryAnalytics } from "@/components/analytics";
import { getInquiryStats } from "@/lib/stats";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "استعلام‌های ورودی", robots: { index: false } };

export default async function HostInquiriesListPage() {
  const user = (await getSessionUser())!;

  // Cities where the host has active daily-rental listings
  const cityRows = await db
    .select({ cityId: properties.cityId })
    .from(properties)
    .innerJoin(categories, eq(properties.categoryId, categories.id))
    .where(and(eq(categories.dealType, "daily"), user.role === "admin" ? undefined as never : eq(properties.userId, user.id)));
  const cityIds = Array.from(new Set(cityRows.map((r) => r.cityId).filter((x): x is number => !!x)));

  const rows = cityIds.length
    ? await db
        .select({ i: inquiries, cityName: cities.name })
        .from(inquiries)
        .leftJoin(cities, eq(inquiries.cityId, cities.id))
        .where(inArray(inquiries.cityId, cityIds))
        .orderBy(desc(inquiries.createdAt))
    : [];
  const stats = rows.length ? await getInquiryStats(inArray(inquiries.cityId, cityIds)) : null;

  return (
    <div className="space-y-6">
      <PageHeader title="استعلام‌های ورودی" icon="MessageQuestion" subtitle={`${toFa(rows.length)} درخواست از مسافران در شهرهای اقامتگاه‌های شما`} />
      {stats ? <InquiryAnalytics stats={stats} /> : null}

      {rows.length === 0 ? (
        <div className="rounded-box border border-dashed border-base-300 bg-base-100 p-16 text-center">
          <Icon name="MessageQuestion" size={56} color="#cbd5e1" />
          <div className="mt-4 font-medium text-base-content">استعلامی برای شهرهای شما موجود نیست</div>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {rows.map(({ i, cityName }) => (
            <Link key={i.id} href={`/host/inquiries/${i.id}`} className="block rounded-box shadow-md bg-base-100 p-4 transition hover:shadow-lg">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-2xs text-base-content/60">#{toFa(i.id)}</div>
                  <div className="mt-1 font-medium text-base-content">{i.requesterName}</div>
                  <div className="text-xs text-base-content/60 font-num">{i.requesterPhone}</div>
                </div>
                <span className="rounded-field bg-warning/10 px-2 py-1 text-2xs font-medium text-warning">{cityName}</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                <span className="inline-flex items-center gap-1 rounded-field bg-base-200 px-2 py-1 text-base-content/70 font-num"><Icon name="Calendar1" size={13} /> {formatJalali(i.checkIn)} تا {formatJalali(i.checkOut)}</span>
                <span className="inline-flex items-center gap-1 rounded-field bg-base-200 px-2 py-1 text-base-content/70 font-num"><Icon name="People" size={13} /> {toFa(i.guests)}</span>
                {i.budget ? <span className="inline-flex items-center gap-1 rounded-field bg-primary/10 px-2 py-1 text-base-content font-num"><Icon name="MoneyRecive" size={13} /> {formatPrice(i.budget)}</span> : null}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
