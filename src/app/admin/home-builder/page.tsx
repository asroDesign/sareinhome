import type { Metadata } from "next";
import { ensureHomeDoc } from "@/app/api/admin/page-builder/route";
import { parseDocument } from "@/lib/page-builder/types";
import PageBuilderClient from "./PageBuilderClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "صفحه‌ساز خانه", robots: { index: false } };

export default async function HomeBuilderPage() {
  const row = await ensureHomeDoc();
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-base-content">صفحه‌ساز حرفه‌ای</h1>
          <p className="mt-1 text-sm text-base-content/60">المان‌ها را با دراگ و دراپ در بوم بچینید و پیش‌نمایش زنده را ببینید. تغییرات در پیش‌نویس ذخیره می‌شوند و با «انتشار» روی سایت فعال می‌شوند.</p>
        </div>
        <a href="/" target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">مشاهده صفحه اصلی</a>
      </div>
      <PageBuilderClient initialDraft={parseDocument(row.draftDoc)} initialPublishedAt={row.publishedAt ? row.publishedAt.toISOString() : null} />
    </div>
  );
}
