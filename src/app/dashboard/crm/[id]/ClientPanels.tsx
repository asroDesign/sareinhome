"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { TextInput, SelectInput, TextareaInput, Field } from "@/components/forms";
import { CONTACT_OUTCOMES, DEAL_TYPES } from "@/lib/crm-constants";

async function post(url: string, method: "POST" | "PATCH", body: unknown) {
  const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return (await res.json().catch(() => ({ ok: false, error: "پاسخ نامعتبر" }))) as { ok: boolean; error?: string };
}

/** Converts a number typed with separators into an integer, or null when empty. */
const toInt = (v: string) => (v.replace(/[,٬\s]/g, "") === "" ? null : Number(v.replace(/[,٬\s]/g, "")));

export function ClientPreferences({
  contactId, dealType, cityId, budgetMax, roomsMin, areaMin, cities,
}: {
  contactId: number; dealType: string | null; cityId: number | null; budgetMax: number | null; roomsMin: number | null; areaMin: number | null;
  cities: { id: number; name: string }[];
}) {
  const router = useRouter();
  const [form, setForm] = useState({
    dealType: dealType ?? "", cityId: cityId ? String(cityId) : "", budgetMax: budgetMax ? String(budgetMax) : "",
    roomsMin: roomsMin ? String(roomsMin) : "", areaMin: areaMin ? String(areaMin) : "",
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const save = async () => {
    setBusy(true); setMessage(null);
    const data = await post(`/api/crm/contacts/${contactId}`, "PATCH", {
      dealType: form.dealType || null,
      cityId: form.cityId ? Number(form.cityId) : null,
      budgetMax: toInt(form.budgetMax),
      roomsMin: toInt(form.roomsMin),
      areaMin: toInt(form.areaMin),
    });
    setBusy(false);
    setMessage(data.ok ? { ok: true, text: "ترجیحات ذخیره شد؛ آگهی‌های مناسب به‌روز شد." } : { ok: false, text: data.error ?? "خطا" });
    if (data.ok) router.refresh();
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-3">
        <Field label="نوع معامله">
          <SelectInput value={form.dealType} onChange={(e) => setForm({ ...form, dealType: e.target.value })} className="w-full">
            <option value="">نامشخص</option>
            {DEAL_TYPES.map((d) => <option key={d.key} value={d.key}>{d.label}</option>)}
          </SelectInput>
        </Field>
        <Field label="شهر">
          <SelectInput value={form.cityId} onChange={(e) => setForm({ ...form, cityId: e.target.value })} className="w-full">
            <option value="">همه شهرها</option>
            {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </SelectInput>
        </Field>
        <Field label={form.dealType === "rent" ? "سقف اجاره ماهانه (تومان)" : form.dealType === "mortgage" ? "سقف ودیعه رهن (تومان)" : form.dealType === "daily" ? "سقف قیمت روزانه (تومان)" : "سقف قیمت (تومان)"}>
          <TextInput inputMode="numeric" dir="ltr" value={form.budgetMax} onChange={(e) => setForm({ ...form, budgetMax: e.target.value })} placeholder="مثلاً ۴۵۰۰۰۰۰۰۰" className="w-full font-num" />
        </Field>
        <Field label="حداقل تعداد اتاق">
          <TextInput inputMode="numeric" dir="ltr" value={form.roomsMin} onChange={(e) => setForm({ ...form, roomsMin: e.target.value })} className="w-full font-num" />
        </Field>
        <Field label="حداقل متراژ (متر)">
          <TextInput inputMode="numeric" dir="ltr" value={form.areaMin} onChange={(e) => setForm({ ...form, areaMin: e.target.value })} className="w-full font-num" />
        </Field>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={busy} onClick={save} className="btn btn-primary btn-sm">{busy ? "در حال ذخیره…" : "ذخیرهٔ ترجیحات"}</button>
        {message ? <span role="status" className={`text-xs ${message.ok ? "text-success" : "text-error"}`}>{message.text}</span> : null}
      </div>
    </div>
  );
}

export function ContactLogForm({ contactId }: { contactId: number }) {
  const router = useRouter();
  const [kind, setKind] = useState<"call" | "message">("call");
  const [outcome, setOutcome] = useState("answered");
  const [note, setNote] = useState("");
  const [nextAt, setNextAt] = useState("");
  const [nextAction, setNextAction] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const save = async () => {
    setBusy(true); setMessage(null);
    const data = await post(`/api/crm/contacts/${contactId}/activities`, "POST", {
      kind, outcome, body: note, nextActionAt: nextAt || undefined, nextAction: nextAction || undefined,
    });
    setBusy(false);
    if (data.ok) {
      setNote(""); setNextAt(""); setNextAction("");
      setMessage({ ok: true, text: "ثبت شد. آخرین تماس با این مشتری به‌روز شد." });
      router.refresh();
    } else {
      setMessage({ ok: false, text: data.error ?? "ثبت انجام نشد." });
    }
  };

  return (
    <div className="grid gap-3 md:grid-cols-2">
      <Field label="نوع ارتباط">
        <SelectInput value={kind} onChange={(e) => setKind(e.target.value as "call" | "message")} className="w-full">
          <option value="call">تماس تلفنی</option>
          <option value="message">پیام (واتساپ / پیامک)</option>
        </SelectInput>
      </Field>
      <Field label="نتیجه">
        <SelectInput value={outcome} onChange={(e) => setOutcome(e.target.value)} className="w-full">
          {CONTACT_OUTCOMES.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
        </SelectInput>
      </Field>
      <div className="md:col-span-2">
        <TextareaInput rows={2} value={note} maxLength={2000} onChange={(e) => setNote(e.target.value)} placeholder="توضیح کوتاه (اختیاری): چه گفت، چه می‌خواهد…" className="w-full" />
      </div>
      <Field label="پیگیری بعدی (اختیاری)">
        <TextInput type="datetime-local" value={nextAt} onChange={(e) => setNextAt(e.target.value)} className="w-full" aria-label="زمان پیگیری بعدی" />
      </Field>
      <Field label="کار بعدی">
        <TextInput value={nextAction} onChange={(e) => setNextAction(e.target.value)} placeholder="مثلاً: ارسال لیست ۳ آپارتمان" className="w-full" />
      </Field>
      <div className="flex flex-wrap items-center gap-3 md:col-span-2">
        <button type="button" disabled={busy} onClick={save} className="btn btn-primary btn-sm">{busy ? "در حال ثبت…" : "ثبت"}</button>
        {message ? <span role="status" className={`text-xs ${message.ok ? "text-success" : "text-error"}`}>{message.text}</span> : null}
      </div>
    </div>
  );
}
