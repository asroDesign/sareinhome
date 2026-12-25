"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { TextInput, TextareaInput } from "@/components/forms";

/** Visit request box on the listing page. Times are entered in Tehran time. */
export default function ViewingRequest({ propertyId, loggedIn, loginHref }: { propertyId: number; loggedIn: boolean; loginHref: string }) {
  const [when, setWhen] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  // Earliest allowed time in Tehran local format, fixed when the form opens.
  const [minValue] = useState(() => new Date(Date.now() + 40 * 60_000 + 3.5 * 3600_000).toISOString().slice(0, 16));

  const submit = async () => {
    if (!when) { setMessage({ ok: false, text: "زمان بازدید را انتخاب کنید." }); return; }
    setBusy(true); setMessage(null);
    try {
      const res = await fetch("/api/viewings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ propertyId, scheduledAt: when, note }),
      });
      const data = await res.json().catch(() => ({ ok: false, error: "پاسخ نامعتبر" }));
      if (data.ok) {
        setMessage({ ok: true, text: "درخواست شما ثبت شد. پس از تأیید مشاور، پیامک و اعلان برای شما ارسال می‌شود." });
        setWhen(""); setNote("");
      } else {
        setMessage({ ok: false, text: data.error ?? "ثبت انجام نشد." });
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
      <p className="mt-1 text-xs leading-6 text-base-content/65">زمان مناسب را انتخاب کنید تا ثبت‌کننده تأیید کند. یادآوری قرار برای هر دو طرف پیامک و اعلان می‌شود.</p>
      {loggedIn ? (
        <div className="mt-3 space-y-2">
          <TextInput type="datetime-local" min={minValue} value={when} onChange={(e) => setWhen(e.target.value)} className="w-full" aria-label="زمان بازدید" />
          <TextareaInput rows={2} value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} placeholder="توضیح کوتاه (اختیاری)" className="w-full" />
          <button type="button" disabled={busy} onClick={submit} className="btn btn-primary btn-outline w-full">
            {busy ? "در حال ثبت..." : "درخواست قرار بازدید"}
          </button>
          {message ? <p role="status" className={`text-xs leading-6 ${message.ok ? "text-success" : "text-error"}`}>{message.text}</p> : null}
        </div>
      ) : (
        <Link href={loginHref} className="btn btn-primary btn-outline mt-3 w-full">ورود برای درخواست بازدید</Link>
      )}
    </div>
  );
}
