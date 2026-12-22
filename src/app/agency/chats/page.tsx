import { Icon } from "@/components/Icon";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default function AgencyChatsPage() {
  return (
    <div className="rounded-3xl border border-dashed border-base-300 bg-base-100 p-16 text-center">
      <Icon name="Messages2" size={56} color="#cbd5e1" />
      <div className="mt-4 font-bold text-base-content">چت با مشتریان</div>
      <p className="mt-1 text-xs text-base-content/60">لیست کامل چت‌های مشتریان با آژانس شما در آینده در دسترس خواهد بود.</p>
      <Link href="/agency" className="mt-4 inline-block rounded-lg bg-info px-4 py-2 text-sm font-bold text-white">بازگشت به پیشخوان</Link>
    </div>
  );
}
