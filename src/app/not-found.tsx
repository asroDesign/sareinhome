import { Icon } from "@/components/Icon";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto grid max-w-2xl place-items-center px-4 py-24 text-center">
      <Icon name="House2" size={72} className="text-base-content/50" />
      <h1 className="mt-6 text-3xl font-extrabold text-base-content">صفحه‌ی مورد نظر یافت نشد</h1>
      <p className="mt-3 text-sm text-base-content/70">شاید آگهی حذف شده یا آدرس اشتباه است.</p>
      <div className="mt-8 flex gap-3">
        <Link href="/" className="rounded-xl bg-success px-6 py-3 text-sm font-bold text-white hover:bg-success">بازگشت به خانه</Link>
        <Link href="/properties" className="rounded-xl border border-base-300 px-6 py-3 text-sm font-bold text-base-content hover:bg-base-200/60">مشاهده آگهی‌ها</Link>
      </div>
    </div>
  );
}
