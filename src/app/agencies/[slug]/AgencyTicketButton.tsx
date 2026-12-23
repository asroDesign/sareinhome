"use client";

import Link from "next/link";
import { useState } from "react";
import { TextInput, TextareaInput } from "@/components/forms";

export default function AgencyTicketButton({ agencyId, agencySlug, isVerified, isOwner }: { agencyId: number; agencySlug: string; isVerified: boolean; isOwner: boolean }) {
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ticketId, setTicketId] = useState<number | null>(null);

  if (isOwner) return <Link href="/agency/tickets" className="btn btn-primary btn-outline flex-1">پیام‌های آژانس</Link>;
  if (!isVerified) return <Link href={`/login?next=${encodeURIComponent(`/agencies/${agencySlug}`)}`} className="btn btn-secondary btn-outline flex-1">ورود برای ارسال پیام</Link>;

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agencyId, subject, body }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) setError(result.error ?? "ارسال پیام انجام نشد.");
      else setTicketId(result.id);
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  };

  return <>
    <button onClick={() => setOpen(true)} className="btn btn-secondary btn-outline flex-1">ارسال پیام با تیکت</button>
    {open ? <div className="fixed inset-0 z-[80] grid place-items-center bg-neutral/60 p-4" onClick={() => setOpen(false)}>
      <section role="dialog" aria-modal="true" aria-labelledby="agency-ticket-title" className="w-full max-w-lg rounded-box bg-base-100 p-6 shadow-2xl" onClick={(event) => event.stopPropagation()}>
        {ticketId ? <>
          <h2 id="agency-ticket-title" className="text-lg font-semibold text-primary">پیام به آژانس ارسال شد</h2>
          <p className="mt-2 text-sm text-base-content/70">شماره تیکت: #{ticketId}. پاسخ آژانس را در پنل کاربری پیگیری کنید.</p>
          <div className="mt-5 flex gap-2"><Link href={`/dashboard/tickets?ticket=${ticketId}`} className="btn btn-primary">مشاهده تیکت</Link><button onClick={() => setOpen(false)} className="btn btn-secondary btn-outline">بستن</button></div>
        </> : <>
          <div className="flex items-center justify-between"><h2 id="agency-ticket-title" className="text-lg font-semibold text-base-content">پیام به آژانس</h2><button onClick={() => setOpen(false)} aria-label="بستن" className="text-xl text-base-content/65">×</button></div>
          <p className="mt-2 text-xs leading-5 text-base-content/60">پیام شما به‌صورت تیکت برای آژانس ثبت می‌شود و پاسخ در پنل کاربری قابل مشاهده است.</p>
          <label className="mt-4 block text-xs font-medium text-base-content">موضوع
            <TextInput value={subject} onChange={(event) => setSubject(event.target.value)} maxLength={240} className="mt-2 w-full font-normal" />
          </label>
          <label className="mt-3 block text-xs font-medium text-base-content">متن پیام
            <TextareaInput value={body} onChange={(event) => setBody(event.target.value)} maxLength={5000} rows={5} className="mt-2 w-full font-normal leading-6" />
          </label>
          {error ? <p role="alert" className="mt-3 rounded-box bg-error/10 p-3 text-xs text-error">{error}</p> : null}
          <button onClick={submit} disabled={busy || subject.trim().length < 3 || !body.trim()} className="mt-4 flex w-full items-center justify-center rounded-box bg-info py-3 text-sm font-medium text-white disabled:opacity-50">{busy ? "در حال ارسال…" : "ثبت و ارسال پیام"}</button>
        </>}
      </section>
    </div> : null}
  </>;
}
