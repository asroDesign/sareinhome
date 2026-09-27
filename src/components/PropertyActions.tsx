"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/Icon";
import { Spinner } from "@/components/Loading";

/** Favorite button — toggles favorite state via API. */
export function FavoriteToggle({ propertyId }: { propertyId: number }) {
  const [isFav, setIsFav] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [needsLogin, setNeedsLogin] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const r = await fetch(`/api/favorites?propertyId=${propertyId}`);
        const d = await r.json();
        setIsFav(!!d.isFavorited);
      } catch { setIsFav(false); }
    })();
  }, [propertyId]);

  const toggle = async () => {
    setBusy(true);
    try {
      const r = await fetch("/api/favorites", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ propertyId }),
      });
      if (r.status === 401) { setNeedsLogin(true); return; }
      const d = await r.json();
      if (d.ok) setIsFav(!!d.isFavorited);
    } finally { setBusy(false); }
  };

  return (
    <>
      <button
        onClick={toggle}
        disabled={busy || isFav === null}
        className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-xs transition ${
          isFav ? "border-rose-200 bg-rose-50 text-rose-700" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
        }`}
      >
        <span className="flex items-center gap-2">
          {busy ? <Spinner size={14} /> : <Icon name="Heart" size={16} color={isFav ? "#e11d48" : "#64748b"} variant={isFav ? "Bold" : "Linear"} />}
          {isFav ? "در علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی"}
        </span>
      </button>

      {needsLogin ? (
        <NeedsLoginModal onClose={() => setNeedsLogin(false)} action="افزودن به علاقه‌مندی" />
      ) : null}
    </>
  );
}

export function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 transition hover:bg-slate-50"
    >
      <span className="flex items-center gap-2">
        <Icon name="Printer" size={16} color="#64748b" />
        چاپ آگهی
      </span>
    </button>
  );
}

export function AddToCaseFileButton({ propertyId }: { propertyId: number }) {
  const [open, setOpen] = useState(false);
  const [files, setFiles] = useState<Array<{ id: number; title: string; clientName: string | null; itemsCount: number }> | null>(null);
  const [busy, setBusy] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newClient, setNewClient] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [needsAuth, setNeedsAuth] = useState(false);

  const loadFiles = async () => {
    setBusy(true);
    try {
      const r = await fetch("/api/case-files");
      if (r.status === 401 || r.status === 403) { setNeedsAuth(true); return; }
      const d = await r.json();
      if (d.ok) setFiles(d.caseFiles);
    } finally { setBusy(false); }
  };

  useEffect(() => {
    if (open && files === null) loadFiles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const addToFile = async (caseFileId: number) => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await fetch(`/api/case-files/${caseFileId}/items`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ propertyId }),
      });
      const d = await r.json();
      if (d.ok) { setMsg("✓ به فایل اضافه شد"); loadFiles(); }
      else setMsg(d.error ?? "خطا");
    } finally { setBusy(false); }
  };

  const createAndAdd = async () => {
    if (!newTitle.trim()) return;
    setBusy(true);
    setMsg(null);
    try {
      const r = await fetch("/api/case-files", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: newTitle.trim(), clientName: newClient || null, propertyIds: [propertyId] }),
      });
      const d = await r.json();
      if (d.ok) {
        setNewTitle(""); setNewClient("");
        setMsg("✓ فایل جدید ایجاد و ملک اضافه شد");
        loadFiles();
      } else setMsg(d.error ?? "خطا");
    } finally { setBusy(false); }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex w-full items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800 transition hover:bg-emerald-100"
      >
        <span className="flex items-center gap-2">
          <Icon name="Folder2" size={16} color="#059669" variant="Bold" />
          افزودن به فایل مشتری (آژانس)
        </span>
      </button>

      {open && typeof document !== "undefined"
        ? createPortal(
            <div className="fixed inset-0 grid place-items-center bg-black/70 p-4 backdrop-blur-sm" style={{ zIndex: 100000 }} onClick={() => setOpen(false)}>
              <div className="w-full max-w-md rounded-2xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <Icon name="Folder2" size={18} color="#059669" />
                    افزودن به فایل مشتری
                  </div>
                  <button onClick={() => setOpen(false)} className="text-slate-400">✕</button>
                </div>

                {needsAuth ? (
                  <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
                    این قابلیت فقط برای مشاورهای املاک (آژانس) در دسترس است. لطفاً با حساب آژانس وارد شوید.
                  </div>
                ) : (
                  <>
                    <div className="mb-3 space-y-1 max-h-52 overflow-y-auto">
                      {busy && files === null ? <div className="grid place-items-center py-6"><Spinner /></div> : null}
                      {files?.length === 0 ? <div className="rounded-lg bg-slate-50 p-3 text-center text-xs text-slate-500">هنوز فایلی نساخته‌اید</div> : null}
                      {files?.map((f) => (
                        <button key={f.id} onClick={() => addToFile(f.id)} className="flex w-full items-center justify-between rounded-lg border border-slate-100 p-2 text-xs hover:bg-slate-50">
                          <div className="text-right">
                            <div className="font-bold text-slate-800">{f.title}</div>
                            {f.clientName ? <div className="text-[10px] text-slate-500">مشتری: {f.clientName}</div> : null}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 font-num">{f.itemsCount} ملک</span>
                            <Icon name="Add" size={14} color="#059669" />
                          </div>
                        </button>
                      ))}
                    </div>

                    <div className="rounded-xl border border-dashed border-emerald-200 bg-emerald-50/40 p-3">
                      <div className="mb-2 text-[11px] font-bold text-emerald-900">➕ ایجاد فایل جدید</div>
                      <input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="عنوان فایل (مثلاً: پیشنهاد آقای احمدی)" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" />
                      <input value={newClient} onChange={(e) => setNewClient(e.target.value)} placeholder="نام مشتری (اختیاری)" className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" />
                      <button onClick={createAndAdd} disabled={busy || !newTitle.trim()} className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 py-2 text-xs font-bold text-white disabled:opacity-40">
                        {busy ? <Spinner size={12} /> : <Icon name="Add" size={14} color="white" />}
                        ایجاد و افزودن این ملک
                      </button>
                    </div>

                    {msg ? <div className="mt-2 rounded-lg bg-slate-50 p-2 text-center text-[11px] text-slate-700">{msg}</div> : null}
                  </>
                )}
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}

function NeedsLoginModal({ onClose, action }: { onClose: () => void; action: string }) {
  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 grid place-items-center bg-black/70 p-4 backdrop-blur-sm" style={{ zIndex: 100000 }} onClick={onClose}>
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-50">
          <Icon name="Lock1" size={32} color="#059669" />
        </div>
        <div className="mt-4 text-lg font-extrabold text-slate-900">برای {action} وارد شوید</div>
        <p className="mt-1 text-xs text-slate-500">با شماره موبایل و کد تایید در چند ثانیه وارد شوید.</p>
        <div className="mt-6 flex gap-2">
          <a href="/login" className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white">ورود</a>
          <button onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold">لغو</button>
        </div>
      </div>
    </div>,
    document.body
  );
}
