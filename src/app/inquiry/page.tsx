import type { Metadata } from "next";
import { listCities } from "@/lib/queries";
import InquiryForm from "./InquiryForm";
import { SITE_URL } from "@/lib/constants";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "استعلام هوشمند رزرو",
  description: "درخواست رزرو خود را ارسال کنید تا سیستم به‌طور خودکار به تمام میزبانان منطقه پیامک و اعلان بفرستد و بهترین پیشنهاد را دریافت کنید.",
  alternates: { canonical: `${SITE_URL}/inquiry` },
};

export default async function Page() {
  const cities = await listCities();
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="mb-6 text-center">
        <div className="text-4xl">🎯</div>
        <h1 className="mt-2 text-2xl font-extrabold text-slate-900">استعلام هوشمند رزرو روزانه</h1>
        <p className="mt-2 text-sm text-slate-500">
          نیاز رزرو خود را وارد کنید — سیستم به‌طور خودکار به تمام میزبانان منطقه پیامک/اعلان ارسال می‌کند و پاسخ‌ها را برایتان لیست می‌کند.
        </p>
      </div>

      <InquiryForm cities={cities.map((c) => ({ id: c.id, name: c.name, provinceName: c.provinceName }))} />

      <div className="mt-8 grid gap-3 text-center md:grid-cols-4">
        {[
          { i: "📝", t: "درخواست خود را ثبت کنید" },
          { i: "📡", t: "ارسال پیامک/اعلان به میزبانان" },
          { i: "💬", t: "دریافت پیشنهاد قیمت" },
          { i: "🎫", t: "انتخاب و رزرو نهایی" },
        ].map((s, i) => (
          <div key={i} className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="text-3xl">{s.i}</div>
            <div className="mt-2 text-xs font-bold text-slate-800">{s.t}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
