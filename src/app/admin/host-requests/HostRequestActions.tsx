"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { TextInput } from "@/components/forms";

export default function HostRequestActions({ id, status }: { id: number; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [open, setOpen] = useState(false);

  const act = async (newStatus: string) => {
    setBusy(true);
    try {
      const r = await fetch(`/api/admin/host-requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus, adminNote: note || null }),
      });
      const d = await r.json();
      if (!d.ok) alert(d.error ?? "خطا");
      setOpen(false);
      setNote("");
      router.refresh();
    } finally { setBusy(false); }
  };

  if (status !== "pending") {
    return <span className="text-2xs text-base-content/65">پاسخ داده شد</span>;
  }

  return (
    <div className="flex flex-col gap-1">
      {open ? (
        <>
          <TextInput value={note} onChange={(e) => setNote(e.target.value)} placeholder="یادداشت..."  />
          <div className="flex gap-1">
            <button onClick={() => act("approved")} disabled={busy} className="btn btn-success btn-sm">تایید</button>
            <button onClick={() => act("rejected")} disabled={busy} className="btn btn-error btn-sm">رد</button>
            <button onClick={() => setOpen(false)} className="btn btn-secondary btn-outline btn-sm">لغو</button>
          </div>
        </>
      ) : (
        <button onClick={() => setOpen(true)} className="btn btn-secondary btn-outline btn-sm">
          بررسی
        </button>
      )}
    </div>
  );
}
