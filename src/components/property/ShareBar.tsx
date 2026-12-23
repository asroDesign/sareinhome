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
    <div className="rounded-box shadow-md bg-base-100 p-5">
      <div className="mb-3 text-xs font-medium text-base-content/60">اشتراک‌گذاری</div>
      <div className="grid grid-cols-3 gap-2">
        {items.map((s) => (
          <a
            key={s.l}
            href={s.href}
            target="_blank"
            rel="noopener noreferrer"
            title={s.l}
            className="btn btn-secondary btn-outline btn-sm"
          >
            <Icon name="Global" size={16} />
            {s.l}
          </a>
        ))}
        <button
          type="button"
          onClick={() => setIgOpen(true)}
          className="btn btn-primary btn-sm col-span-3"
        >
          اشتراک در اینستاگرام
        </button>
      </div>
      <button
        onClick={copy}
        className="btn btn-secondary btn-outline mt-2 w-full"
      >
        {copied ? "کپی شد" : "کپی لینک آگهی"}
      </button>

      {igOpen ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick={() => setIgOpen(false)}>
          <div className="w-full max-w-md overflow-hidden rounded-box bg-base-100" onClick={(e) => e.stopPropagation()}>
            <div className="bg-primary p-4 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs opacity-80">اشتراک در اینستاگرام</div>
                  <div className="text-sm font-medium">مراحل ساده</div>
                </div>
                <button onClick={() => setIgOpen(false)} className="grid h-8 w-8 place-items-center rounded-full bg-white/20"><Icon name="CloseLine" size={18} /></button>
              </div>
            </div>
            <div className="space-y-3 p-5 text-sm">
              <p className="rounded-field bg-warning/10 p-2 text-xs text-warning">
                اینستاگرام از اشتراک مستقیم لینک پشتیبانی نمی‌کند. برای اشتراک‌گذاری:
              </p>
              <ol className="list-decimal space-y-2 pr-4 text-xs leading-6 text-base-content">
                <li>کپشن آماده را کپی کنید</li>
                <li>تصویر آگهی را ذخیره کرده و در استوری/پست خود قرار دهید</li>
                <li>کپشن را در پست پیست کنید</li>
                <li>لینک را در بیوی خود قرار دهید یا در استوری از استیکر لینک استفاده کنید</li>
              </ol>
              <div className="rounded-field border border-base-300 bg-base-200/60 p-3">
                <div className="mb-1 text-xs font-medium text-base-content/60">کپشن آماده:</div>
                <pre className="whitespace-pre-wrap break-words text-xs leading-6 text-base-content">{igCaption}</pre>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={copyCaption}
                  className="btn btn-error flex-1"
                >
                  {captionCopied ? "کپشن کپی شد" : "کپی کپشن"}
                </button>
                <a
                  href="https://www.instagram.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-error btn-outline flex-1"
                >
                  باز کردن اینستاگرام <Icon name="ArrowLeft2" size={16} className="inline-block align-middle" />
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
