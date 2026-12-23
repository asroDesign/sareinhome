import { Icon } from "@/components/Icon";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto grid max-w-2xl place-items-center px-4 py-24 text-center">
      <Icon name="House2" size={72} className="text-base-content/65" />
      <h1 className="mt-6 text-3xl font-semibold text-base-content">صفحه‌ی مورد نظر یافت نشد</h1>
      <p className="mt-3 text-sm text-base-content/70">شاید آگهی حذف شده یا آدرس اشتباه است.</p>
      <div className="mt-8 flex gap-3">
        <Link href="/" className="btn btn-primary">بازگشت به خانه</Link>
        <Link href="/properties" className="btn btn-secondary btn-outline">مشاهده آگهی‌ها</Link>
      </div>
    </div>
  );
}
