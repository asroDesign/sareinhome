"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { TextInput, TextareaInput } from "@/components/forms";
import { WEEKDAY_LABELS } from "@/lib/viewing-slots";

type Slot = { at: string; dayKey: string; minute: number };

function timeLabel(iso: string) {
  return new Date(iso).toLocaleTimeString("fa-IR", { timeZone: "Asia/Tehran", hour: "2-digit", minute: "2-digit" });
}
function dayLabel(dayKey: string) {
  const d = new Date(`${dayKey}T12:00:00+03:30`);
  return `${WEEKDAY_LABELS[(d.getUTCDay() + 1) % 7]} ${d.toLocaleDateString("fa-IR", { timeZone: "Asia/Tehran", month: "short", day: "numeric" })}`;
}

/**
 * Visit request on the listing page. When the owner has set visiting hours, the visitor picks a free slot;
 * otherwise a free time can be typed (Tehran time), still validated by the server.
 */
export default function ViewingRequest({ propertyId, loggedIn, loginHref }: { propertyId: number; loggedIn: boolean; loginHref: string }) {
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [hasRules, setHasRules] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [manual, setManual] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!loggedIn) return;
    let alive = true;
    fetch(`/api/viewings/slots?propertyId=${propertyId}`)
      .then((r) => r.json())
      .then((d) => { if (alive) { setHasRules(!!d.hasRules); setSlots(d.ok ? d.slots : []); } })
      .catch(() => { if (alive) setSlots([]); });
    return () => { alive = false; };
  }, [loggedIn, propertyId]);

  const byDay = new Map<string, Slot[]>();
  for (const s of slots ?? []) byDay.set(s.dayKey, [...(byDay.get(s.dayKey) ?? []), s]);

  const submit = async () => {
    const scheduledAt = hasRules ? picked : manual;
    if (!scheduledAt) { setMessage({ ok: false, text: "یک زمان را انتخاب کنید." }); return; }
    setBusy(true); setMessage(null);
    try {
      const res = await fetch("/api/viewings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ propertyId, scheduledAt, note }),
      });
      const data = await res.json().catch(() => ({ ok: false, error: "پاسخ نامعتبر" }));
      if (data.ok) {
        setMessage({ ok: true, text: "درخواست شما ثبت شد. پس از تأیید مالک، پیامک و اعلان برای شما ارسال می‌شود." });
        setPicked(null); setManual(""); setNote("");
        // Refresh slots so the chosen time disappears.
        fetch(`/api/viewings/slots?propertyId=${propertyId}`).then((r) => r.json()).then((d) => { if (d.ok) setSlots(d.slots); });
      } else {
        setMessage({ ok: false, text: data.error ?? "ثبت انجام نشد." });
        if (res.status === 409 && hasRules) fetch(`/api/viewings/slots?propertyId=${propertyId}`).then((r) => r.json()).then((d) => { if (d.ok) setSlots(d.slots); });
      }
    } catch {
      setMessage({ ok: false, text: "ارتباط با سرور برقرار نشد." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-box bg-base-100 p-5 shadow-md">
      <div className="flex items-center gap-2 text-sm font-medium text-base-content">
        <Icon name="Calendar1" size={18} className="text-primary" /> قرار بازدید
      </div>
      <p className="mt-1 text-xs leading-6 text-base-content/65">
        زمان آزاد را انتخاب کنید. بعد از تأیید مالک، یادآوری یک روز و یک ساعت قبل برای هر دو طرف پیامک و اعلان می‌شود.
      </p>

      {loggedIn ? (
        <div className="mt-3 space-y-3">
          {slots === null ? (
            <p className="text-xs text-base-content/60">در حال دریافت زمان‌های آزاد…</p>
          ) : hasRules ? (
            slots.length === 0 ? (
              <p className="text-xs leading-6 text-warning">در ۱۴ روز آینده زمان آزادی برای این بازدید نیست.</p>
            ) : (
              <div className="max-h-72 space-y-3 overflow-y-auto pe-1">
                {[...byDay.entries()].map(([day, list]) => (
                  <div key={day}>
                    <div className="mb-1 text-xs font-medium text-base-content/70">{dayLabel(day)}</div>
                    <div className="flex flex-wrap gap-2">
                      {list.map((s) => (
                        <button
                          key={s.at}
                          type="button"
                          onClick={() => setPicked(s.at)}
                          aria-pressed={picked === s.at}
                          className={`btn btn-xs font-num ${picked === s.at ? "btn-primary" : "btn-outline"}`}
                        >
                          {timeLabel(s.at)}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            <TextInput type="datetime-local" value={manual} onChange={(e) => setManual(e.target.value)} className="w-full" aria-label="زمان بازدید (به وقت تهران)" />
          )}

          <TextareaInput rows={2} value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} placeholder="توضیح کوتاه (اختیاری)" className="w-full" />
          <button type="button" disabled={busy || (hasRules && !picked)} onClick={submit} className="btn btn-primary btn-outline w-full">
            {busy ? "در حال ثبت..." : hasRules && picked ? `درخواست بازدید ${timeLabel(picked)}` : "درخواست قرار بازدید"}
          </button>
          {message ? <p role="status" className={`text-xs leading-6 ${message.ok ? "text-success" : "text-error"}`}>{message.text}</p> : null}
        </div>
      ) : (
        <Link href={loginHref} className="btn btn-primary btn-outline mt-3 w-full">ورود برای درخواست بازدید</Link>
      )}
    </div>
  );
}
