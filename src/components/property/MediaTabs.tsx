"use client";
import { toFa } from "@/lib/format";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { OptimizedImage } from "@/components/OptimizedImage";
import { aparatEmbedUrl } from "@/lib/rich-content";
export function MediaTabs({
  images, videos, virtualTourUrl, floorPlanUrl, threeDModelUrl, brochureUrl,
}: {
  images: string[];
  videos: string[];
  virtualTourUrl: string | null;
  floorPlanUrl: string | null;
  threeDModelUrl: string | null;
  brochureUrl: string | null;
}) {
  const tabs: { key: string; label: string; count?: number }[] = [
    { key: "photos", label: "تصاویر", count: images.length },
  ];
  if (videos.length > 0) tabs.push({ key: "videos", label: "ویدیو", count: videos.length });
  if (virtualTourUrl) tabs.push({ key: "tour", label: "تور مجازی ۳۶۰°" });
  if (floorPlanUrl) tabs.push({ key: "plan", label: "نقشه ساختمان" });
  if (threeDModelUrl) tabs.push({ key: "3d", label: "مدل ۳ بعدی" });
  if (brochureUrl) tabs.push({ key: "brochure", label: "بروشور PDF" });

  const [tab, setTab] = useState(tabs[0].key);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="flex flex-wrap gap-1 border-b border-slate-100 p-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-lg px-3 py-2 text-xs font-bold ${
              tab === t.key ? "bg-emerald-600 text-white" : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            {t.label}{t.count !== undefined ? ` (${toFa(t.count)})` : ""}
          </button>
        ))}
      </div>
      <div className="p-3">
        {tab === "photos" && (
          <div className="grid grid-cols-3 gap-2">
            {images.map((img, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={img} alt={`img-${i}`} className="aspect-square rounded-lg object-cover" />
            ))}
          </div>
        )}
        {tab === "videos" && (
          <div className="space-y-3">
            {videos.map((v, i) => (
              aparatEmbedUrl(v) ? <div key={i} className="aspect-video overflow-hidden rounded-lg bg-black"><iframe src={aparatEmbedUrl(v)!} title={`ویدیوی آگهی ${i + 1}`} loading="lazy" allow="fullscreen; picture-in-picture" allowFullScreen className="h-full w-full border-0" /></div> : <video key={i} src={v} controls playsInline preload="metadata" className="w-full rounded-lg bg-black" />
            ))}
          </div>
        )}
        {tab === "tour" && virtualTourUrl && (
          <div className="aspect-video overflow-hidden rounded-lg">
            <iframe loading="lazy" src={virtualTourUrl} className="h-full w-full" allow="fullscreen; gyroscope; accelerometer" title="تور مجازی" />
          </div>
        )}
        {tab === "plan" && floorPlanUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={floorPlanUrl} alt="نقشه ساختمان" className="w-full rounded-lg object-contain" />
        )}
        {tab === "3d" && threeDModelUrl && (
          <div className="grid place-items-center rounded-lg bg-slate-900 p-8 text-white">
            <div className="text-4xl"><Icon name="Box1" size={32} /></div>
            <div className="mt-2 text-sm font-bold">مدل سه‌بعدی</div>
            <a href={threeDModelUrl} target="_blank" rel="noopener noreferrer" className="mt-3 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold hover:bg-emerald-700">
              مشاهده مدل ←
            </a>
          </div>
        )}
        {tab === "brochure" && brochureUrl && (
          <div className="grid place-items-center rounded-lg bg-slate-50 p-8 text-slate-700">
            <div className="text-4xl"><Icon name="DocumentText" size={32} /></div>
            <div className="mt-2 text-sm font-bold">بروشور PDF</div>
            <a href={brochureUrl} target="_blank" rel="noopener noreferrer" className="mt-3 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white">
              دانلود بروشور ←
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
