"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { TextareaInput } from "@/components/forms";

export default function TicketReply({
  id,
  status,
  canClose = true,
  canInternal = false,
  placeholder = "پاسخ خود را بنویسید...",
}: {
  id: number;
  status: string;
  canClose?: boolean;
  canInternal?: boolean;
  placeholder?: string;
}) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [internal, setInternal] = useState(false);

  const send = async (close?: boolean) => {
    if (!text.trim() && !close) return;
    setBusy(true);
    try {
      await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticketId: id, body: text || (status === "open" ? "این تیکت بسته شد." : "این تیکت دوباره باز شد."), isInternal: internal && !close }),
      });
      if (close) {
        await fetch(`/api/admin/tickets/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: status === "open" ? "closed" : "open" }),
        });
      }
      setText("");
      setInternal(false);
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <TextareaInput value={text} onChange={(e) => setText(e.target.value)} rows={3} placeholder={placeholder} className="w-full" />
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button
          onClick={() => send(false)}
          disabled={busy || !text.trim()}
          className="btn btn-primary btn-sm flex-1"
        >
          {internal ? "ثبت یادداشت داخلی" : "ارسال پاسخ"}
        </button>
        {canInternal ? (
          <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-base-content/70">
            <input type="checkbox" checked={internal} onChange={(e) => setInternal(e.target.checked)} className="checkbox checkbox-xs checkbox-warning" />
            یادداشت داخلی (فقط همکاران)
          </label>
        ) : null}
        {canClose ? (
          <button
            onClick={() => send(true)}
            disabled={busy}
            className="btn btn-error btn-outline btn-sm"
          >
            {status === "open" ? "بستن تیکت" : "باز کردن تیکت"}
          </button>
        ) : null}
      </div>
      {internal ? (
        <p className="mt-2 text-xs text-warning">این یادداشت برای کاربر قابل مشاهده نیست و فقط همکاران این تیکت و مدیر آن را می‌بینند.</p>
      ) : null}
    </div>
  );
}
