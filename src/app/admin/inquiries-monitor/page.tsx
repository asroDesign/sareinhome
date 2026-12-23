import { PageHeader } from "@/components/ui";
import type { Metadata } from "next";
import InquiriesMonitorClient from "./InquiriesMonitorClient";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "مانیتور زنده استعلام", robots: { index: false } };

export default function InquiriesMonitorPage() {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageHeader title="مانیتور زنده استعلام‌ها" icon="Activity" subtitle="تمام استعلام‌های در جریان + پاسخ‌های میزبان‌ها به‌صورت لحظه‌ای (هر ۵ ثانیه به‌روزرسانی می‌شود)" />
        <div className="flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary">
          <span className="grid h-2 w-2 animate-pulse rounded-full bg-success"></span>
          Live
        </div>
      </div>
      <InquiriesMonitorClient />
    </div>
  );
}
