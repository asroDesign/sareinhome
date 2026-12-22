"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { TextareaInput } from "@/components/forms";

export default function TicketReply({ id, status, canClose = true, placeholder = "پاسخ خود را بنویسید..." }: { id: number; status: string; canClose?: boolean; placeholder?: string }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  const send = async (close?: boolean) => {
    if (!text.trim() && !close) return;
    setBusy(true);
    try {
      await fetch("/api/tickets", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticketId: id, body: text || "این تیکت بسته شد." }),
      });
      if (close) {
        await fetch(`/api/admin/tickets/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: "closed" }) });
      }
      setText("");
      router.refresh();
    } finally { setBusy(false); }
  };

  return (
    <div>
      <TextareaInput value={text} onChange={(e) => setText(e.target.value)} rows={3} placeholder={placeholder} className="w-full" />
      <div className="mt-2 flex gap-2">
        <button onClick={() => send(false)} disabled={busy || !text.trim()} className="flex-1 rounded-lg bg-emerald-600 py-2 text-xs font-bold text-white disabled:opacity-40">ارسال پاسخ</button>
        {canClose && status === "open" ? (
          <button onClick={() => send(true)} disabled={busy} className="rounded-lg border border-rose-200 px-4 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50">بستن تیکت</button>
        ) : null}
      </div>
    </div>
  );
}
