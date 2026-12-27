"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { TextInput } from "@/components/forms";

/**
 * Owner: confirm, mark done, propose another time, or cancel.
 * Visitor: accept or decline a proposed time, or cancel.
 */
export default function ViewingActions({ id, status, role }: { id: number; status: string; role: "owner" | "visitor" }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [proposing, setProposing] = useState(false);
  const [proposal, setProposal] = useState("");

  const run = async (body: Record<string, unknown>) => {
    setBusy(true); setError("");
    const res = await fetch(`/api/viewings/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({ ok: false, error: "پاسخ نامعتبر" }));
    setBusy(false);
    if (!data.ok) { setError(data.error ?? "خطا"); return; }
    setProposing(false); setProposal("");
    router.refresh();
  };

  const btn = (label: string, onClick: () => void, tone: string) => (
    <button key={label} type="button" disabled={busy} onClick={onClick} className={`btn btn-xs ${tone}`}>{label}</button>
  );

  const actions: React.ReactNode[] = [];
  if (role === "owner" && status === "requested") actions.push(btn("تأیید", () => run({ status: "confirmed" }), "btn-success"));
  if (role === "owner" && status === "confirmed") actions.push(btn("انجام شد", () => run({ status: "done" }), "btn-primary btn-outline"));
  if (role === "owner" && (status === "requested" || status === "confirmed")) actions.push(btn("زمان دیگر پیشنهاد بده", () => setProposing((v) => !v), "btn-info btn-outline"));
  if (role === "visitor" && status === "reschedule_proposed") {
    actions.push(btn("پذیرش زمان جدید", () => run({ status: "accept_reschedule" }), "btn-success"));
  }
  if (status === "requested" || status === "confirmed" || status === "reschedule_proposed") {
    actions.push(btn(role === "visitor" && status === "reschedule_proposed" ? "رد زمان جدید و لغو" : "لغو", () => run({ status: "cancelled" }), "btn-error btn-outline"));
  }

  if (actions.length === 0) return <span className="text-xs text-base-content/50">—</span>;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">{actions}</div>
      {proposing && role === "owner" ? (
        <div className="flex flex-wrap items-center gap-2">
          <TextInput type="datetime-local" aria-label="زمان پیشنهادی (به وقت تهران)" value={proposal} onChange={(e) => setProposal(e.target.value)} className="input-sm" />
          <button type="button" disabled={busy || !proposal} onClick={() => run({ status: "reschedule", proposedAt: proposal })} className="btn btn-info btn-xs">ارسال پیشنهاد</button>
        </div>
      ) : null}
      {error ? <span role="alert" className="block text-xs text-error">{error}</span> : null}
    </div>
  );
}
