"use client";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { TextareaInput } from "@/components/forms";
const REPORT_REASONS = [
  "قیمت نادرست",
  "آگهی تکراری",
  "فروخته شده / پر شده",
  "اطلاعات نادرست",
  "کلاهبرداری / جعلی",
  "تصاویر نامناسب",
  "شماره تماس نادرست",
  "سایر",
];

export function ReportButton({ propertyId }: { propertyId: number }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [desc, setDesc] = useState("");
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!reason) return;
    setLoading(true);
    try {
      const r = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ propertyId, reason, description: desc }),
      });
      const d = await r.json();
      if (d.ok) setDone(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex w-full items-center justify-between rounded-lg border border-transparent px-1 py-2 text-xs text-rose-600 hover:bg-rose-50"
      >
        <span>گزارش تخلف</span> <Icon name="Flag" size={16} />
      </button>
      {open ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick={() => setOpen(false)}>
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-slate-100 p-4">
              <div className="font-bold text-slate-900">گزارش تخلف آگهی</div>
              <button onClick={() => setOpen(false)} className="text-slate-400">✕</button>
            </div>
            {done ? (
              <div className="p-6 text-center">
                <div className="text-4xl"><Icon name="TickCircle" size={32} /></div>
                <div className="mt-2 font-bold text-slate-800">گزارش شما ثبت شد</div>
                <div className="mt-1 text-xs text-slate-500">کارشناسان ما در اسرع وقت بررسی می‌کنند.</div>
                <button onClick={() => { setOpen(false); setDone(false); setReason(""); setDesc(""); }} className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white">
                  بستن
                </button>
              </div>
            ) : (
              <div className="p-5">
                <div className="mb-2 text-xs font-bold text-slate-700">دلیل گزارش</div>
                <div className="flex flex-wrap gap-1.5">
                  {REPORT_REASONS.map((r) => (
                    <button
                      key={r}
                      onClick={() => setReason(r)}
                      className={`rounded-lg border px-3 py-1.5 text-xs ${reason === r ? "border-rose-500 bg-rose-50 font-bold text-rose-700" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
                <TextareaInput
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  rows={3}
                  placeholder="توضیحات (اختیاری)"
                  className="mt-4 w-full"
                />
                <button
                  disabled={!reason || loading}
                  onClick={submit}
                  className="mt-3 w-full rounded-lg bg-rose-600 py-2.5 text-sm font-bold text-white disabled:opacity-40 hover:bg-rose-700"
                >
                  {loading ? "در حال ارسال..." : "ثبت گزارش"}
                </button>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
