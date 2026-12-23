import type { Metadata } from "next";
import { listCities } from "@/lib/queries";
import InquiryForm from "./InquiryForm";
import { getSiteUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
 const SITE_URL = await getSiteUrl();
 return {
  title: "استعلام هوشمند رزرو",
  description: "درخواست رزرو خود را ارسال کنید تا سیستم به‌طور خودکار به تمام میزبانان منطقه پیامک و اعلان بفرستد و بهترین پیشنهاد را دریافت کنید.",
  alternates: { canonical: `${SITE_URL}/inquiry` },
 openGraph: { type: "website", url: `${SITE_URL}/inquiry`, title: "استعلام هوشمند رزرو اقامتگاه", description: "تاریخ سفر و مقصد را انتخاب کنید و پیشنهاد میزبان‌ها را مقایسه کنید.", locale: "fa_IR" },
};
}

export default async function Page() {
  const cities = await listCities();
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:py-12">
      <div className="mb-7 rounded-box bg-primary px-6 py-8 text-white sm:px-10 sm:py-10">
        <div className="text-xs font-medium text-white/80">برای تاریخ و ظرفیت انتخابی شما</div>
        <h1 className="mt-2 text-2xl font-semibold sm:text-3xl">استعلام هوشمند اقامتگاه روزانه</h1>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-white/85">
          یک درخواست ثبت کنید؛ سامانه اقامتگاه‌های دارای ظرفیت آزاد در شهر مقصد را پیدا می‌کند و برای میزبان‌هایشان پیامک و اعلان می‌فرستد تا پیشنهاد قیمت دریافت کنید.
        </p>
      </div>

      <InquiryForm cities={cities.map((c) => ({ id: c.id, name: c.name, provinceName: c.provinceName }))} />

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {["ثبت تاریخ و ظرفیت سفر", "بررسی ظرفیت آزاد", "اطلاع‌رسانی به میزبان‌ها", "مقایسه پیشنهاد و رزرو"].map((step, i) => (
          <div key={step} className="flex items-center gap-3 rounded-box shadow-md bg-base-100 p-4">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary">{(i + 1).toLocaleString("fa-IR")}</span>
            <div className="text-xs font-medium text-base-content">{step}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
