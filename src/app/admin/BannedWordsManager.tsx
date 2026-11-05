"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";

type Word = { id: number; word: string; scope: string };

export default function BannedWordsManager({ initial }: { initial: Word[] }) {
  const [words, setWords] = useState<Word[]>(initial);
  const [input, setInput] = useState("");
  const [scope, setScope] = useState<"all" | "chat" | "listing">("all");
  const [busy, setBusy] = useState(false);

  const refresh = async () => {
    const r = await fetch("/api/admin/banned-words");
    const d = await r.json();
    if (d.ok) setWords(d.words);
  };
  useEffect(() => {
    setWords(initial);
  }, [initial]);

  const add = async () => {
    if (!input.trim() || busy) return;
    setBusy(true);
    try {
      const r = await fetch("/api/admin/banned-words", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ word: input.trim(), scope }),
      });
      const d = await r.json();
      if (d.ok) {
        setInput("");
        await refresh();
      } else {
        alert(d.error ?? "خطا");
      }
    } finally {
      setBusy(false);
    }
  };
  const remove = async (id: number) => {
    setBusy(true);
    try {
      await fetch(`/api/admin/banned-words?id=${id}`, { method: "DELETE" });
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        {words.map((w) => (
          <span key={w.id} className="group flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1 text-[11px] font-bold text-rose-700">
            <span className="text-[9px] font-semibold text-rose-400">[{w.scope}]</span>
            {w.word}
            <button onClick={() => remove(w.id)} aria-label="حذف واژه" className="btn btn-ghost btn-square btn-xs text-error"><Icon name="CloseSquare" size={14} /></button>
          </span>
        ))}
        {words.length === 0 ? <div className="text-xs text-slate-500">کلمه‌ای ثبت نشده.</div> : null}
      </div>
      <div className="mt-3 flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
          placeholder="افزودن کلمه ممنوعه..."
          className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs"
        />
        <select value={scope} onChange={(e) => setScope(e.target.value as "all" | "chat" | "listing")} className="rounded-lg border border-slate-200 px-2 py-2 text-xs">
          <option value="all">همه</option>
          <option value="chat">چت</option>
          <option value="listing">آگهی</option>
        </select>
        <button onClick={add} disabled={busy || !input.trim()} className="rounded-lg bg-rose-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-40">
          افزودن
        </button>
      </div>
    </div>
  );
}
