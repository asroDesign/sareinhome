"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { Spinner } from "@/components/Loading";
import { toFa } from "@/lib/format";

type Faq = { id: number; question: string; answer: string; sortOrder: number };

export default function FaqsManager({ initial }: { initial: Faq[] }) {
  const router = useRouter();
  const [rows, setRows] = useState<Faq[]>(initial);
  const [busy, setBusy] = useState<number | "new" | null>(null);
  const [newQ, setNewQ] = useState("");
  const [newA, setNewA] = useState("");

  const add = async () => {
    if (!newQ.trim() || !newA.trim()) return;
    setBusy("new");
    try {
      const r = await fetch("/api/admin/faqs", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: newQ, answer: newA, sortOrder: (rows[rows.length - 1]?.sortOrder ?? 0) + 10 }),
      });
      const d = await r.json();
      if (d.ok) { setRows([...rows, d.faq]); setNewQ(""); setNewA(""); router.refresh(); }
    } finally { setBusy(null); }
  };

  const save = async (id: number, patch: Partial<Faq>) => {
    setBusy(id);
    try {
      await fetch(`/api/admin/faqs/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) });
      setRows(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    } finally { setBusy(null); }
  };

  const remove = async (id: number) => {
    if (!confirm("این سوال حذف شود؟")) return;
    setBusy(id);
    try {
      await fetch(`/api/admin/faqs/${id}`, { method: "DELETE" });
      setRows(rows.filter((r) => r.id !== id));
      router.refresh();
    } finally { setBusy(null); }
  };

  return (
    <div className="space-y-4">
      {/* Add new */}
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
        <div className="mb-2 flex items-center gap-2 text-sm font-bold text-emerald-900">
          <Icon name="AddSquare" size={16} color="#059669" variant="Bold" />
          افزودن سوال جدید
        </div>
        <input value={newQ} onChange={(e) => setNewQ(e.target.value)} placeholder="سوال (مثلاً: چطور آگهی ثبت کنم؟)" className="mb-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
        <textarea value={newA} onChange={(e) => setNewA(e.target.value)} rows={3} placeholder="پاسخ کامل به این سوال..." className="mb-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
        <button onClick={add} disabled={busy === "new" || !newQ || !newA} className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-40">
          {busy === "new" ? <Spinner size={14} /> : <Icon name="Add" size={14} color="white" />}
          افزودن
        </button>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Icon name="MessageQuestion" size={56} color="#cbd5e1" />
          <div className="mt-4 font-bold text-slate-800">هنوز سوالی ثبت نشده</div>
        </div>
      ) : rows.map((r, idx) => <FaqRow key={r.id} row={r} idx={idx} busy={busy === r.id} onSave={(p) => save(r.id, p)} onRemove={() => remove(r.id)} />)}
    </div>
  );
}

function FaqRow({ row, idx, busy, onSave, onRemove }: { row: Faq; idx: number; busy: boolean; onSave: (p: Partial<Faq>) => void; onRemove: () => void }) {
  const [q, setQ] = useState(row.question);
  const [a, setA] = useState(row.answer);
  const dirty = q !== row.question || a !== row.answer;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="mb-2 flex items-center justify-between">
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 font-num">#{toFa(idx + 1)}</span>
        <div className="flex gap-1">
          {dirty ? (
            <button onClick={() => onSave({ question: q, answer: a })} disabled={busy} className="rounded-md bg-emerald-600 px-2 py-1 text-[10px] font-bold text-white">ذخیره</button>
          ) : null}
          <button onClick={onRemove} disabled={busy} className="grid h-6 w-6 place-items-center rounded-md border border-rose-200 text-rose-600 hover:bg-rose-50">
            <Icon name="Trash" size={12} color="#e11d48" />
          </button>
        </div>
      </div>
      <input value={q} onChange={(e) => setQ(e.target.value)} className="mb-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-bold" />
      <textarea value={a} onChange={(e) => setA(e.target.value)} rows={2} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" />
    </div>
  );
}
