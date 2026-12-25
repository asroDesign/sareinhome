"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Action = { status: "confirmed" | "cancelled" | "done"; label: string; tone: string };

/** Confirm, cancel or complete a visit. Visitors only see the cancel action. */
export default function ViewingActions({ id, status, role }: { id: number; status: string; role: "owner" | "visitor" }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const actions: Action[] = [];
  if (role === "owner" && status === "requested") actions.push({ status: "confirmed", label: "تأیید", tone: "btn-success" });
  if (role === "owner" && status === "confirmed") actions.push({ status: "done", label: "انجام شد", tone: "btn-primary btn-outline" });
  if ((status === "requested" || status === "confirmed")) actions.push({ status: "cancelled", label: "لغو", tone: "btn-error btn-outline" });

  const run = async (next: Action["status"]) => {
    setBusy(true); setError("");
    const res = await fetch(`/api/viewings/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: next }) });
    const data = await res.json().catch(() => ({ ok: false, error: "پاسخ نامعتبر" }));
    setBusy(false);
    if (!data.ok) { setError(data.error ?? "خطا"); return; }
    router.refresh();
  };

  if (actions.length === 0) return <span className="text-xs text-base-content/50">—</span>;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {actions.map((a) => (
        <button key={a.status} type="button" disabled={busy} onClick={() => run(a.status)} className={`btn btn-xs ${a.tone}`}>{a.label}</button>
      ))}
      {error ? <span className="text-xs text-error">{error}</span> : null}
    </div>
  );
}
