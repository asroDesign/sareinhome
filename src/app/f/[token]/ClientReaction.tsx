"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { Spinner } from "@/components/Loading";
import { TextareaInput } from "@/components/forms";

export default function ClientReaction({
  shareToken, itemId, current, currentNote, accent,
}: {
  shareToken: string;
  itemId: number;
  current: string | null;
  currentNote: string | null;
  accent: string;
}) {
  const [reaction, setReaction] = useState(current ?? "");
  const [note, setNote] = useState(currentNote ?? "");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showNoteBox, setShowNoteBox] = useState(false);

  const send = async (r: string, n?: string) => {
    setBusy(true);
    try {
      await fetch(`/api/case-files/share/${shareToken}/reaction`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId, reaction: r, note: n ?? note }),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    } finally { setBusy(false); }
  };

  const options: Array<{ v: string; l: string; c: string; icon: "Like1" | "LikeShapes" | "Dislike" }> = [
    { v: "liked", l: "پسندیدم", c: "bg-emerald-500 hover:bg-emerald-600", icon: "Like1" },
    { v: "interested", l: "علاقه‌مندم", c: "bg-amber-500 hover:bg-amber-600", icon: "LikeShapes" },
    { v: "disliked", l: "نپسندیدم", c: "bg-rose-500 hover:bg-rose-600", icon: "Dislike" },
  ];

  void accent;

  return (
    <div className="flex flex-wrap items-center gap-1">
      {options.map((o) => (
        <button
          key={o.v}
          onClick={() => { setReaction(o.v); send(o.v); }}
          disabled={busy}
          className={`flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-bold text-white transition ${reaction === o.v ? o.c : "bg-slate-300 hover:bg-slate-400"}`}
        >
          {busy && reaction === o.v ? <Spinner size={12} /> : <Icon name={o.icon} size={12} color="white" variant="Bold" />}
          {o.l}
        </button>
      ))}
      <button
        onClick={() => setShowNoteBox(!showNoteBox)}
        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700"
      >
        <Icon name="DocumentText" size={14} /> یادداشت
      </button>
      {saved ? <span className="text-[11px] font-bold text-emerald-600">✓ ذخیره شد</span> : null}
      {showNoteBox ? (
        <div className="mt-2 w-full">
          <TextareaInput
            value={note}
            onChange={(e) => setNote(e.target.value)}
            onBlur={() => send(reaction || "interested", note)}
            rows={2}
            placeholder="نظر یا سوال خود درباره این ملک را بنویسید..."
            className="w-full"
          />
        </div>
      ) : currentNote ? (
        <div className="mt-2 flex w-full items-start gap-1 rounded-lg bg-slate-50 p-2 text-[11px] text-slate-600"><Icon name="Messages2" size={13} className="mt-0.5 shrink-0" /> {currentNote}</div>
      ) : null}
    </div>
  );
}
