import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/db";
import { cities, inquiries, inquiryResponses } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { Icon } from "@/components/Icon";
import { formatPrice, toFa } from "@/lib/format";
import { formatJalali } from "@/lib/jalali";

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

  void inquiryResponses;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
            <Icon name="Sms" size={26} color="#059669" variant="Bold" />
            استعلام‌های من
          </h1>
          <p className="mt-1 text-sm text-slate-500">{toFa(rows.length)} استعلام ارسال شده</p>
        </div>
        <Link href="/inquiry" className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700">
          <Icon name="Add" size={16} color="white" />
          استعلام جدید
        </Link>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-16 text-center">
          <Icon name="Sms" size={56} color="#cbd5e1" />
          <div className="mt-4 font-bold text-slate-800">هنوز استعلامی ارسال نکرده‌اید</div>
          <p className="mt-1 text-xs text-slate-500">با ارسال استعلام، بهترین پیشنهاد از میزبان‌های منطقه را دریافت کنید</p>
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map(({ i, cityName, responseCount }) => (
            <div key={i.id} className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-[10px] text-slate-500">استعلام #{toFa(i.id)}</div>
                  <div className="mt-1 flex items-center gap-1 font-bold text-slate-800"><Icon name="MapPin" size={14} /> {cityName ?? "—"}</div>
                  <div className="mt-1 text-[11px] text-slate-500 font-num">
                    {formatJalali(i.checkIn)} → {formatJalali(i.checkOut)}
                  </div>
                </div>
                <div className="text-left">
                  <div className="text-xs text-slate-500">پاسخ‌های دریافتی</div>
                  <div className="text-2xl font-extrabold text-emerald-700 font-num">{toFa(responseCount)}</div>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3 text-[11px]">
                <span className="inline-flex items-center gap-1 rounded-md bg-base-200 px-2 py-1 text-base-content/70 font-num"><Icon name="People" size={13} /> {toFa(i.guests)} نفر</span>
                {i.budget ? <span className="inline-flex items-center gap-1 rounded-md bg-success/10 px-2 py-1 text-success font-num"><Icon name="MoneyRecive" size={13} /> {formatPrice(i.budget)}</span> : null}
                <span className="inline-flex items-center gap-1 rounded-md bg-info/10 px-2 py-1 text-info font-num"><Icon name="Brodcast" size={13} /> {toFa(i.notifiedCount)} میزبان مطلع شد</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
