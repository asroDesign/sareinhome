import type { Metadata } from "next";
import Calculator from "./Calculator";
import { SITE_URL } from "@/lib/constants";
import { Icon } from "@/components/Icon";

export const metadata: Metadata = {
  title: "محاسبه‌ی کمیسیون املاک",
  description: "محاسبه آنلاین کمیسیون خرید، فروش، رهن، اجاره و پیش‌فروش ملک طبق فرمول رسمی اتحادیه املاک.",
  alternates: { canonical: `${SITE_URL}/tools/commission` },
};

export default function Page() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="flex items-center gap-2 text-2xl font-extrabold text-base-content"><Icon name="Calculator" size={24} className="text-primary" /> محاسبه‌ی کمیسیون املاک</h1>
      <p className="mt-2 text-sm text-base-content/60">فرمول رسمی ۰٫۵٪ (فروش) و ۲۵٪ اجاره ماه اول (اجاره).</p>
      <Calculator />
    </div>
  );
}
