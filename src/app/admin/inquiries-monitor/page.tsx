import type { Metadata } from "next";
import InquiriesMonitorClient from "./InquiriesMonitorClient";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "مانیتور زنده استعلام", robots: { index: false } };

export default function InquiriesMonitorPage() {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
            <Icon name="Activity" size={26} color="#e11d48" variant="Bold" />
            مانیتور زنده استعلام‌ها
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            تمام استعلام‌های در جریان + پاسخ‌های میزبان‌ها به‌صورت لحظه‌ای (هر ۵ ثانیه به‌روزرسانی می‌شود)
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-700">
          <span className="grid h-2 w-2 animate-pulse rounded-full bg-emerald-500"></span>
          Live
        </div>
      </div>
      <InquiriesMonitorClient />
    </div>
  );
}
