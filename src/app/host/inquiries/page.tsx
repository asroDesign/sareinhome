import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/db";
import { categories, cities, inquiries, properties } from "@/db/schema";
import { and, desc, eq, inArray } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { Icon } from "@/components/Icon";
import { formatPrice, toFa } from "@/lib/format";
import { formatJalali } from "@/lib/jalali";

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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-base-content">
          <Icon name="MessageQuestion" size={26} color="#d97706" variant="Bold" />
          استعلام‌های ورودی
        </h1>
        <p className="mt-1 text-sm text-base-content/60">{toFa(rows.length)} درخواست از مسافران در شهرهای اقامتگاه‌های شما</p>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-base-300 bg-base-100 p-16 text-center">
          <Icon name="MessageQuestion" size={56} color="#cbd5e1" />
          <div className="mt-4 font-bold text-base-content">استعلامی برای شهرهای شما موجود نیست</div>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {rows.map(({ i, cityName }) => (
            <Link key={i.id} href={`/host/inquiries/${i.id}`} className="block rounded-2xl border border-base-300 bg-base-100 p-4 transition hover:border-warning/30 hover:shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-[10px] text-base-content/60">#{toFa(i.id)}</div>
                  <div className="mt-1 font-bold text-base-content">{i.requesterName}</div>
                  <div className="text-[11px] text-base-content/60 font-num">{i.requesterPhone}</div>
                </div>
                <span className="rounded-md bg-warning/10 px-2 py-1 text-[10px] font-bold text-warning">{cityName}</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1 rounded-md bg-base-200 px-2 py-1 text-base-content/70 font-num"><Icon name="Calendar1" size={13} /> {formatJalali(i.checkIn)} → {formatJalali(i.checkOut)}</span>
                <span className="inline-flex items-center gap-1 rounded-md bg-base-200 px-2 py-1 text-base-content/70 font-num"><Icon name="People" size={13} /> {toFa(i.guests)}</span>
                {i.budget ? <span className="inline-flex items-center gap-1 rounded-md bg-success/10 px-2 py-1 text-success font-num"><Icon name="MoneyRecive" size={13} /> {formatPrice(i.budget)}</span> : null}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
