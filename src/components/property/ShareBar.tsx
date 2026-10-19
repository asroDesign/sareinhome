"use client";
import { useState } from "react";
import { Icon } from "@/components/Icon";
export function ShareBar({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const [igOpen, setIgOpen] = useState(false);
  const [captionCopied, setCaptionCopied] = useState(false);
  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);
  const igCaption = `${title}\n\nمشاهده کامل: ${url}\n\n#املاک #خرید_ملک #اجاره #املاک‌یاب`;

  const items = [
    { l: "تلگرام", i: "تلگرام", href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`, onClick: undefined },
    { l: "واتساپ", i: "واتساپ", href: `https://wa.me/?text=${encodedTitle}%20${encodedUrl}`, onClick: undefined },
    { l: "توییتر", i: "توییتر", href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`, onClick: undefined },
    { l: "فیسبوک", i: "فیسبوک", href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`, onClick: undefined },
    { l: "لینکدین", i: "لینکدین", href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`, onClick: undefined },
  ];

  const copy = () => {
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  const copyCaption = () => {
    navigator.clipboard.writeText(igCaption);
    setCaptionCopied(true);
    setTimeout(() => setCaptionCopied(false), 1500);
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="mb-3 text-xs font-bold text-slate-500">اشتراک‌گذاری</div>
      <div className="grid grid-cols-3 gap-2">
        {items.map((s) => (
          <a
            key={s.l}
            href={s.href}
            target="_blank"
            rel="noopener noreferrer"
            title={s.l}
            className="flex flex-col items-center gap-1 rounded-lg border border-slate-200 py-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Icon name="Global" size={16} />
            {s.l}
          </a>
        ))}
        <button
          type="button"
          onClick={() => setIgOpen(true)}
          className="col-span-3 flex items-center justify-center gap-2 rounded-lg border border-fuchsia-200 bg-gradient-to-l from-fuchsia-50 to-pink-50 py-2.5 text-[11px] font-bold text-fuchsia-700 hover:bg-fuchsia-100"
        >
          اشتراک در اینستاگرام
        </button>
      </div>
      <button
        onClick={copy}
        className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
      >
        {copied ? "کپی شد" : "کپی لینک آگهی"}
      </button>

      {igOpen ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick={() => setIgOpen(false)}>
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white" onClick={(e) => e.stopPropagation()}>
            <div className="bg-gradient-to-l from-fuchsia-500 to-pink-600 p-4 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs opacity-80">اشتراک در اینستاگرام</div>
                  <div className="text-sm font-bold">مراحل ساده</div>
                </div>
                <button onClick={() => setIgOpen(false)} className="grid h-8 w-8 place-items-center rounded-full bg-white/20">✕</button>
              </div>
            </div>
            <div className="space-y-3 p-5 text-sm">
              <p className="rounded-lg bg-amber-50 p-2 text-[11px] text-amber-800">
                اینستاگرام از اشتراک مستقیم لینک پشتیبانی نمی‌کند. برای اشتراک‌گذاری:
              </p>
              <ol className="list-decimal space-y-2 pr-4 text-xs leading-6 text-slate-700">
                <li>کپشن آماده را کپی کنید</li>
                <li>تصویر آگهی را ذخیره کرده و در استوری/پست خود قرار دهید</li>
                <li>کپشن را در پست پیست کنید</li>
                <li>لینک را در بیوی خود قرار دهید یا در استوری از استیکر لینک استفاده کنید</li>
              </ol>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="mb-1 text-[11px] font-bold text-slate-500">کپشن آماده:</div>
                <pre className="whitespace-pre-wrap break-words text-[11px] leading-6 text-slate-700">{igCaption}</pre>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={copyCaption}
                  className="flex-1 rounded-lg bg-fuchsia-600 py-2.5 text-sm font-bold text-white hover:bg-fuchsia-700"
                >
                  {captionCopied ? "کپشن کپی شد" : "کپی کپشن"}
                </button>
                <a
                  href="https://www.instagram.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 rounded-lg border border-fuchsia-300 bg-white py-2.5 text-center text-sm font-bold text-fuchsia-700 hover:bg-fuchsia-50"
                >
                  باز کردن اینستاگرام ←
                </a>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Suggested price panel + copy-to-price action */
