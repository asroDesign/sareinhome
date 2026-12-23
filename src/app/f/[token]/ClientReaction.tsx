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
    { v: "liked", l: "پسندیدم", c: "bg-primary hover:bg-primary", icon: "Like1" },
    { v: "interested", l: "علاقه‌مندم", c: "bg-warning hover:bg-warning", icon: "LikeShapes" },
    { v: "disliked", l: "نپسندیدم", c: "bg-error hover:bg-error", icon: "Dislike" },
  ];

  void accent;

  return (
    <div className="flex flex-wrap items-center gap-1">
      {options.map((o) => (
        <button
          key={o.v}
          onClick={() => { setReaction(o.v); send(o.v); }}
          disabled={busy}
          className={`flex items-center gap-1 rounded-field px-3 py-2 text-xs font-medium text-white transition ${reaction === o.v ? o.c : "bg-base-300 hover:bg-neutral"}`}
        >
          {busy && reaction === o.v ? <Spinner size={12} /> : <Icon name={o.icon} size={12} color="white" />}
          {o.l}
        </button>
      ))}
      <button
        onClick={() => setShowNoteBox(!showNoteBox)}
        className="btn btn-secondary btn-outline btn-sm"
      >
        <Icon name="DocumentText" size={14} /> یادداشت
      </button>
      {saved ? <span className="text-xs font-medium text-success"><Icon name="TickCircle" size={16} className="inline-block align-middle" /> ذخیره شد</span> : null}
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
        <div className="mt-2 flex w-full items-start gap-1 rounded-field bg-base-200/60 p-2 text-xs text-base-content/70"><Icon name="Messages2" size={13} className="mt-0.5 shrink-0" /> {currentNote}</div>
      ) : null}
    </div>
  );
}
