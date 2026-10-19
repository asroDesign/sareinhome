import { Icon } from "@/components/Icon";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto grid max-w-2xl place-items-center px-4 py-24 text-center">
      <Icon name="House2" size={72} className="text-slate-400" />
      <h1 className="mt-6 text-3xl font-extrabold text-slate-900">صفحه‌ی مورد نظر یافت نشد</h1>
      <p className="mt-3 text-sm text-slate-600">شاید آگهی حذف شده یا آدرس اشتباه است.</p>
      <div className="mt-8 flex gap-3">
        <Link href="/" className="rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-700">بازگشت به خانه</Link>
        <Link href="/properties" className="rounded-xl border border-slate-200 px-6 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50">مشاهده آگهی‌ها</Link>
      </div>
    </div>
  );
}
