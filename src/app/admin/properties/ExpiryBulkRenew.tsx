"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TextInput } from "@/components/forms";
import { toFa } from "@/lib/format";
import { RENEWAL_PRESETS } from "@/lib/property-renewal-constants";

export default function ExpiryBulkRenew() {
  const router = useRouter();
  const [scope, setScope] = useState<"expired" | "archived">("expired");
  const [days, setDays] = useState<number>(90);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const apply = async () => {
    setBusy(true); setMessage("");
    try {
      const r = await fetch("/api/admin/properties/renew-bulk", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scope, days }),
      });
      const d = await r.json().catch(() => null);
      if (!r.ok || !d?.ok) throw new Error(d?.error ?? "تمدید دسته‌ای ناموفق بود.");
      setMessage(`${toFa(d.renewed)} آگهی تمدید شد${d.failed ? `، ${toFa(d.failed)} ناموفق` : ""}.`);
      router.refresh();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "تمدید دسته‌ای ناموفق بود.");
    } finally { setBusy(false); }
  };

  return (
    <div className="flex flex-wrap items-end gap-2 rounded-2xl border border-primary/30 bg-primary/5 p-3">
      <div>
        <div className="mb-1 text-[11px] font-bold text-base-content/70">تمدید دسته‌ای (مستقل از پکیج)</div>
        <div className="flex items-center gap-1.5">
          <select value={scope} onChange={(e) => setScope(e.target.value as "expired" | "archived")} className="select select-bordered select-sm">
            <option value="expired">آگهی‌های منقضی‌شده</option>
            <option value="archived">آگهی‌های آرشیوی</option>
          </select>
          {RENEWAL_PRESETS.map((d) => (
            <button key={d} onClick={() => setDays(d)} className={`rounded-full px-3 py-1.5 text-xs font-bold ${days === d ? "bg-primary text-primary-content" : "bg-base-200 text-base-content/70"}`}>{toFa(d)} روز</button>
          ))}
          <TextInput type="number" min={1} max={3650} value={String(days)} onChange={(e) => setDays(Number(e.target.value))} className="w-24 font-num" />
          <button onClick={apply} disabled={busy || !Number.isSafeInteger(days) || days < 1} className="btn btn-primary btn-sm">
            {busy ? "در حال تمدید…" : "تمدید همه"}
          </button>
        </div>
      </div>
      {message ? <span className="text-xs font-bold text-base-content/70">{message}</span> : null}
    </div>
  );
}
