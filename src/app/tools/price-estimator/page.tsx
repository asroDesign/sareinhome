import type { Metadata } from "next";
import PriceEstimator from "./PriceEstimator";
import { db } from "@/db";
import { neighborhoods } from "@/db/schema";
import { SITE_URL } from "@/lib/constants";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "تخمین قیمت ملک",
  description: "تخمین آنلاین قیمت ملک بر اساس منطقه، متراژ، سن بنا، تعداد خواب، امکانات و ضرایب رسمی.",
  alternates: { canonical: `${SITE_URL}/tools/price-estimator` },
};

export default async function Page() {
  const list = await db.select().from(neighborhoods);
  const options = list.map((n) => ({ id: n.id, name: n.name, avgPrice: n.avgPrice ?? 50_000_000 }));
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="flex items-center gap-2 text-2xl font-extrabold text-base-content"><Icon name="Calculator" size={24} className="text-primary" /> محاسبه‌گر قیمت ملک</h1>
      <p className="mt-2 text-sm text-base-content/60">با تنظیم مشخصات ملک، قیمت تقریبی را در لحظه ببینید.</p>
      <PriceEstimator options={options} />
    </div>
  );
}
