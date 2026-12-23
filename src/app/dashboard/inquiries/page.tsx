import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/db";
import { cities, inquiries } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { expireStaleInquiries } from "@/lib/inquiry";
import { Icon } from "@/components/Icon";
import { formatPrice, toFa } from "@/lib/format";
import { formatJalali } from "@/lib/jalali";
import { PageHeader } from "@/components/ui";
import { InquiryAnalytics } from "@/components/analytics";
import { getInquiryStats } from "@/lib/stats";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "استعلام‌های من", robots: { index: false } };

export default async function MyInquiriesPage() {
  const user = (await getSessionUser())!;
  const rows = await db
    .select({
      i: inquiries, cityName: cities.name,
      responseCount: sql<number>`(select count(*)::int from inquiry_responses where inquiry_id = ${inquiries.id})`,
    })
    .from(inquiries)
    .leftJoin(cities, eq(inquiries.cityId, cities.id))
    .where(eq(inquiries.requesterPhone, user.phone))
    .orderBy(desc(inquiries.createdAt));

  const stats = rows.length ? await getInquiryStats(eq(inquiries.requesterPhone, user.phone)) : null;

  return (
    <div className="space-y-6">
      <PageHeader title="استعلام‌های من" icon="MessageQuestion" subtitle={`${toFa(rows.length)} استعلام ارسال شده`} action={{ href: "/inquiry", label: "استعلام جدید" }} />
      {stats ? <InquiryAnalytics stats={stats} compact /> : null}

      {rows.length === 0 ? (
        <div className="rounded-box border border-dashed border-base-300 bg-base-100 p-16 text-center">
          <Icon name="Sms" size={56} color="#cbd5e1" />
          <div className="mt-4 font-medium text-base-content">هنوز استعلامی ارسال نکرده‌اید</div>
          <p className="mt-1 text-xs text-base-content/60">با ارسال استعلام، بهترین پیشنهاد از میزبان‌های منطقه را دریافت کنید</p>
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map(({ i, cityName, responseCount }) => (
            <div key={i.id} className="rounded-box shadow-md bg-base-100 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-2xs text-base-content/60">استعلام #{toFa(i.id)}</div>
                  <div className="mt-1 flex items-center gap-1 font-medium text-base-content"><Icon name="MapPin" size={14} /> {cityName ?? "—"}</div>
                  <div className="mt-1 text-xs text-base-content/60 font-num">
                    {formatJalali(i.checkIn)} تا {formatJalali(i.checkOut)}
                  </div>
                </div>
                <div className="text-left">
                  <div className="text-xs text-base-content/60">پاسخ‌های دریافتی</div>
                  <div className="text-2xl font-semibold text-primary font-num">{toFa(responseCount)}</div>
                  <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-2xs font-medium ${i.status === "open" ? "bg-error/10 text-error" : "bg-base-200 text-base-content/60"}`}>
                    {i.status === "open" ? "در جریان دریافت پاسخ" : i.status === "expired" ? "مهلت پاسخ پایان یافته" : "بسته"}
                  </span>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2 border-t border-base-300 pt-3 text-xs">
                <span className="inline-flex items-center gap-1 rounded-field bg-base-200 px-2 py-1 text-base-content/70 font-num"><Icon name="People" size={13} /> {toFa(i.guests)} نفر</span>
                {i.budget ? <span className="inline-flex items-center gap-1 rounded-field bg-primary/10 px-2 py-1 text-base-content font-num"><Icon name="MoneyRecive" size={13} /> {formatPrice(i.budget)}</span> : null}
                <span className="inline-flex items-center gap-1 rounded-field bg-info/10 px-2 py-1 text-info font-num"><Icon name="Brodcast" size={13} /> {toFa(i.notifiedCount)} میزبان مطلع شد</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
