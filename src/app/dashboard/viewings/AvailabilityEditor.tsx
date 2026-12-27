"use client";

import { useEffect, useState } from "react";
import { WEEKDAY_LABELS, minuteLabel } from "@/lib/viewing-slots";

type Row = { on: boolean; start: string; end: string; slot: number };
const DEFAULT: Row = { on: false, start: "10:00", end: "18:00", slot: 30 };
const toMinute = (t: string) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
// Iranian week order: Saturday first.
const ORDER = [0, 1, 2, 3, 4, 5, 6];

/** Owner's weekly visiting hours. Visitors can only book inside these windows. */
export default function AvailabilityEditor() {
  const [rows, setRows] = useState<Row[]>(() => ORDER.map(() => ({ ...DEFAULT })));
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    fetch("/api/viewings/availability").then((r) => r.json()).then((d) => {
      if (!d.ok) return;
      setRows(ORDER.map((wd) => {
        const rule = (d.rules as { weekday: number; startMinute: number; endMinute: number; slotMinutes: number }[]).find((r) => r.weekday === wd);
        return rule
          ? { on: true, start: minuteLabel(rule.startMinute), end: minuteLabel(rule.endMinute), slot: rule.slotMinutes }
          : { ...DEFAULT };
      }));
      setLoaded(true);
    }).catch(() => setLoaded(true));
  }, []);

  const update = (i: number, patch: Partial<Row>) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  const save = async () => {
    setBusy(true); setMessage(null);
    const rules = rows
      .map((r, i) => ({ r, wd: ORDER[i] }))
      .filter(({ r }) => r.on)
      .map(({ r, wd }) => ({ weekday: wd, startMinute: toMinute(r.start), endMinute: toMinute(r.end), slotMinutes: r.slot }));
    const res = await fetch("/api/viewings/availability", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rules }) });
    const data = await res.json().catch(() => ({ ok: false, error: "پاسخ نامعتبر" }));
    setBusy(false);
    setMessage(data.ok ? { ok: true, text: rules.length ? "ساعت‌های بازدید ذخیره شد." : "ساعت‌های بازدید حذف شد؛ بازدیدکننده می‌تواند زمان آزاد را خودش وارد کند." } : { ok: false, text: data.error ?? "ذخیره انجام نشد." });
  };

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        {ORDER.map((wd, i) => {
          const r = rows[i];
          return (
            <div key={wd} className="flex flex-wrap items-center gap-2 rounded-field border border-base-300 p-2 text-sm">
              <label className="flex w-28 items-center gap-2">
                <input type="checkbox" className="checkbox checkbox-sm" checked={r.on} disabled={!loaded} onChange={(e) => update(i, { on: e.target.checked })} />
                {WEEKDAY_LABELS[wd]}
              </label>
              <input type="time" aria-label={`شروع ${WEEKDAY_LABELS[wd]}`} className="input input-sm font-num" value={r.start} disabled={!r.on} onChange={(e) => update(i, { start: e.target.value })} />
              <span className="text-xs text-base-content/60">تا</span>
              <input type="time" aria-label={`پایان ${WEEKDAY_LABELS[wd]}`} className="input input-sm font-num" value={r.end} disabled={!r.on} onChange={(e) => update(i, { end: e.target.value })} />
              <select aria-label={`طول بازدید ${WEEKDAY_LABELS[wd]}`} className="select select-sm" value={r.slot} disabled={!r.on} onChange={(e) => update(i, { slot: Number(e.target.value) })}>
                {[30, 60, 15, 90, 120].map((m) => <option key={m} value={m}>هر {m} دقیقه</option>)}
              </select>
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-3">
        <button type="button" disabled={busy || !loaded} onClick={save} className="btn btn-primary btn-sm">{busy ? "در حال ذخیره…" : "ذخیرهٔ ساعت‌های بازدید"}</button>
        {message ? <span role="status" className={`text-xs ${message.ok ? "text-success" : "text-error"}`}>{message.text}</span> : null}
      </div>
    </div>
  );
}
