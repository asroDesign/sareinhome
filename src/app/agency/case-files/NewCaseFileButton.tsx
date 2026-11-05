"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/Icon";
import { Spinner } from "@/components/Loading";

export default function NewCaseFileButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [dealType, setDealType] = useState("sale");
  const [theme, setTheme] = useState("emerald");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!title.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const r = await fetch("/api/case-files", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, clientName, clientPhone, dealType, theme }),
      });
      const d = await r.json();
      if (!d.ok) { setError(d.error ?? "خطا"); return; }
      setOpen(false);
      router.push(`/agency/case-files/${d.caseFile.id}`);
      router.refresh();
    } finally { setBusy(false); }
  };

  return (
    <>
      <button onClick={() => setOpen(true)} className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700">
        <Icon name="Add" size={16} color="white" />
        فایل جدید
      </button>

      {open && typeof document !== "undefined"
        ? createPortal(
            <div className="fixed inset-0 grid place-items-center bg-black/70 p-4 backdrop-blur-sm" style={{ zIndex: 100000 }} onClick={() => setOpen(false)}>
              <div className="w-full max-w-md rounded-2xl bg-white p-6" onClick={(e) => e.stopPropagation()}>
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-slate-900">
                    <Icon name="Folder2" size={20} color="#059669" variant="Bold" />
                    ایجاد فایل مشتری جدید
                  </div>
                  <button onClick={() => setOpen(false)} aria-label="بستن" className="btn btn-ghost btn-square btn-xs text-base-content/50"><Icon name="CloseSquare" size={15} /></button>
                </div>
                <div className="space-y-3">
                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-slate-700">عنوان فایل *</span>
                    <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثلاً: پیشنهادهای آقای احمدی" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block">
                      <span className="mb-1 block text-xs font-bold text-slate-700">نام مشتری</span>
                      <input value={clientName} onChange={(e) => setClientName(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-xs font-bold text-slate-700">موبایل مشتری</span>
                      <input value={clientPhone} onChange={(e) => setClientPhone(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-num" />
                    </label>
                  </div>
                  <label className="block">
                    <span className="mb-1 block text-xs font-bold text-slate-700">نوع معامله مورد نظر</span>
                    <select value={dealType} onChange={(e) => setDealType(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                      <option value="sale">فروش</option>
                      <option value="rent">اجاره</option>
                      <option value="mortgage">رهن کامل</option>
                      <option value="daily">اجاره روزانه</option>
                    </select>
                  </label>
                  <div>
                    <span className="mb-2 flex items-center gap-1 text-xs font-bold text-slate-700"><Icon name="Palette" size={14} /> تم پرزنتیشن</span>
                    <div className="flex gap-2">
                      {["emerald", "indigo", "amber", "rose", "slate"].map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setTheme(t)}
                          className={`h-9 flex-1 rounded-lg bg-gradient-to-br ${themeColor(t)} ring-offset-2 transition ${theme === t ? "ring-2 ring-slate-900" : ""}`}
                          aria-label={t}
                        />
                      ))}
                    </div>
                  </div>
                  {error ? <div className="rounded-lg bg-rose-50 p-2 text-xs text-rose-700">{error}</div> : null}
                  <button onClick={submit} disabled={busy || !title.trim()} className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white disabled:opacity-40">
                    {busy ? <Spinner size={16} /> : <Icon name="Add" size={16} color="white" />}
                    ایجاد فایل
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}

function themeColor(t: string) {
  const m: Record<string, string> = {
    emerald: "from-emerald-500 to-teal-600",
    indigo: "from-indigo-500 to-purple-600",
    amber: "from-amber-500 to-orange-600",
    rose: "from-rose-500 to-pink-600",
    slate: "from-slate-700 to-slate-900",
  };
  return m[t] ?? m.emerald;
}
