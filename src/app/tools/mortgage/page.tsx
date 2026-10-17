import type { Metadata } from "next";
import Converter from "./Converter";
import { SITE_URL } from "@/lib/constants";

export const metadata: Metadata = {
  title: "تبدیل رهن و اجاره",
  description: "تبدیل مبلغ رهن به اجاره ماهیانه و بالعکس با فرمول رایج بازار املاک ایران.",
  alternates: { canonical: `${SITE_URL}/tools/mortgage` },
};

export default function Page() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-extrabold text-slate-900">🔄 تبدیل رهن و اجاره</h1>
      <p className="mt-2 text-sm text-slate-500">فرمول رایج: به‌ازای هر ۱ میلیون تومان رهن = ۳۰ هزار تومان اجاره ماهانه.</p>
      <Converter />
    </div>
  );
}
