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
    <div className="flex flex-wrap items-end gap-2 rounded-box bg-base-100 p-6 shadow-md">
      <div>
        <div className="mb-4 ds-title text-base-content">تمدید دسته‌ای (مستقل از پکیج)</div>
        <div className="flex flex-wrap items-center gap-2">
          <select value={scope} onChange={(e) => setScope(e.target.value as "expired" | "archived")} className="select w-full sm:w-52">
            <option value="expired">آگهی‌های منقضی‌شده</option>
            <option value="archived">آگهی‌های آرشیوی</option>
          </select>
          {RENEWAL_PRESETS.map((d) => (
            <button key={d} onClick={() => setDays(d)} className={`btn btn-sm ${days === d ? "btn-primary" : "btn-primary btn-soft"}`}>{toFa(d)} روز</button>
          ))}
          <TextInput type="number" min={1} max={3650} value={String(days)} onChange={(e) => setDays(Number(e.target.value))} className="w-24 font-num" />
          <button onClick={apply} disabled={busy || !Number.isSafeInteger(days) || days < 1} className="btn btn-primary">
            {busy ? "در حال تمدید…" : "تمدید همه"}
          </button>
        </div>
      </div>
      {message ? <span className="text-xs font-medium text-base-content/70">{message}</span> : null}
    </div>
  );
}
