"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/Icon";
import { Spinner } from "@/components/Loading";
import { TextInput } from "@/components/forms";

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
          isFav ? "border-error/30 bg-error/10 text-error" : "border-base-300 bg-base-100 text-base-content hover:bg-base-200/60"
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
      className="flex w-full items-center justify-between rounded-lg border border-base-300 bg-base-100 px-3 py-2 text-xs text-base-content transition hover:bg-base-200/60"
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
        onClick={() => { setOpen(true); if (files === null) void loadFiles(); }}
        className="flex w-full items-center justify-between rounded-lg border border-success/30 bg-success/10 px-3 py-2 text-xs text-success transition hover:bg-success/10"
      >
        <span className="flex items-center gap-2">
          <Icon name="Folder2" size={16} color="#059669" variant="Bold" />
          افزودن به فایل مشتری (آژانس)
        </span>
      </button>

      {open && typeof document !== "undefined"
        ? createPortal(
            <div className="fixed inset-0 grid place-items-center bg-black/70 p-4 backdrop-blur-sm" style={{ zIndex: 100000 }} onClick={() => setOpen(false)}>
              <div className="w-full max-w-md rounded-2xl bg-base-100 p-5" onClick={(e) => e.stopPropagation()}>
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-bold text-base-content">
                    <Icon name="Folder2" size={18} color="#059669" />
                    افزودن به فایل مشتری
                  </div>
                  <button onClick={() => setOpen(false)} className="text-base-content/65">✕</button>
                </div>

                {needsAuth ? (
                  <div className="rounded-xl bg-warning/10 p-3 text-xs text-warning">
                    این قابلیت فقط برای مشاورهای املاک (آژانس) در دسترس است. لطفاً با حساب آژانس وارد شوید.
                  </div>
                ) : (
                  <>
                    <div className="mb-3 space-y-1 max-h-52 overflow-y-auto">
                      {busy && files === null ? <div className="grid place-items-center py-6"><Spinner /></div> : null}
                      {files?.length === 0 ? <div className="rounded-lg bg-base-200/60 p-3 text-center text-xs text-base-content/60">هنوز فایلی نساخته‌اید</div> : null}
                      {files?.map((f) => (
                        <button key={f.id} onClick={() => addToFile(f.id)} className="flex w-full items-center justify-between rounded-lg border border-base-300 p-2 text-xs hover:bg-base-200/60">
                          <div className="text-right">
                            <div className="font-bold text-base-content">{f.title}</div>
                            {f.clientName ? <div className="text-[10px] text-base-content/60">مشتری: {f.clientName}</div> : null}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-success/10 px-2 py-0.5 text-[10px] font-bold text-success font-num">{f.itemsCount} ملک</span>
                            <Icon name="Add" size={14} color="#059669" />
                          </div>
                        </button>
                      ))}
                    </div>

                    <div className="rounded-xl border border-dashed border-success/30 bg-success/10 p-3">
                      <div className="mb-2 text-[11px] font-bold text-success">ایجاد فایل جدید</div>
                      <TextInput value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="عنوان فایل (مثلاً: پیشنهاد آقای احمدی)" className="w-full" />
                      <TextInput value={newClient} onChange={(e) => setNewClient(e.target.value)} placeholder="نام مشتری (اختیاری)" className="mt-2 w-full" />
                      <button onClick={createAndAdd} disabled={busy || !newTitle.trim()} className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-success py-2 text-xs font-bold text-white disabled:opacity-40">
                        {busy ? <Spinner size={12} /> : <Icon name="Add" size={14} color="white" />}
                        ایجاد و افزودن این ملک
                      </button>
                    </div>

                    {msg ? <div className="mt-2 rounded-lg bg-base-200/60 p-2 text-center text-[11px] text-base-content">{msg}</div> : null}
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
      <div className="w-full max-w-sm rounded-2xl bg-base-100 p-6 text-center" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-success/10">
          <Icon name="Lock1" size={32} color="#059669" />
        </div>
        <div className="mt-4 text-lg font-extrabold text-base-content">برای {action} وارد شوید</div>
        <p className="mt-1 text-xs text-base-content/60">با شماره موبایل و کد تایید در چند ثانیه وارد شوید.</p>
        <div className="mt-6 flex gap-2">
          <a href="/login" className="flex-1 rounded-xl bg-success py-2.5 text-sm font-bold text-white">ورود</a>
          <button onClick={onClose} className="rounded-xl border border-base-300 px-4 py-2.5 text-sm font-semibold">لغو</button>
        </div>
      </div>
    </div>,
    document.body
  );
}
