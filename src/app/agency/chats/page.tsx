import { Icon } from "@/components/Icon";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default function AgencyChatsPage() {
  return (
    <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-16 text-center">
      <Icon name="Messages2" size={56} color="#cbd5e1" />
      <div className="mt-4 font-bold text-slate-800">چت با مشتریان</div>
      <p className="mt-1 text-xs text-slate-500">لیست کامل چت‌های مشتریان با آژانس شما در آینده در دسترس خواهد بود.</p>
      <Link href="/agency" className="mt-4 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-bold text-white">بازگشت به پیشخوان</Link>
    </div>
  );
}
