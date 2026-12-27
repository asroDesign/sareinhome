"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { TextInput, SelectInput, TextareaInput, Field } from "@/components/forms";
import { Icon } from "@/components/Icon";
import { CRM_CATEGORIES, ACTIVITY_KINDS } from "@/lib/crm-constants";

async function send(url: string, method: "POST" | "PATCH" | "DELETE", body?: unknown) {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({ ok: false, error: "پاسخ نامعتبر" }));
  return data as { ok: boolean; error?: string; id?: number };
}

export function AddSuggestionButton({ userId, propertyIds, source }: { userId: number; propertyIds: number[]; source: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true); setError("");
          const data = await send("/api/crm/contacts", "POST", { userId, propertyIds, source, category: source === "viewing" ? "interested" : "visited" });
          setBusy(false);
          if (data.ok && data.id) router.push(`/dashboard/crm/${data.id}`);
          else setError(data.error ?? "خطا");
        }}
        className="btn btn-primary btn-xs"
      >
        <Icon name="Add" size={12} /> افزودن به CRM
      </button>
      {error ? <span className="text-2xs text-error">{error}</span> : null}
    </div>
  );
}

export function NewContactForm() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", phone: "", category: "new" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async () => {
    setBusy(true); setError("");
    const data = await send("/api/crm/contacts", "POST", form);
    setBusy(false);
    if (data.ok && data.id) router.push(`/dashboard/crm/${data.id}`);
    else setError(data.error ?? "ثبت انجام نشد.");
  };
  return (
    <div className="space-y-3">
      <Field label="نام مشتری"><TextInput value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full" /></Field>
      <Field label="شماره موبایل (اختیاری)"><TextInput dir="ltr" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="09xxxxxxxxx" className="w-full font-num" /></Field>
      <Field label="دسته‌بندی">
        <SelectInput value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full">
          {CRM_CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
        </SelectInput>
      </Field>
      {error ? <p role="alert" className="text-xs text-error">{error}</p> : null}
      <button type="button" disabled={busy} onClick={submit} className="btn btn-primary w-full">{busy ? "در حال ثبت..." : "ثبت مشتری"}</button>
    </div>
  );
}

export function ContactEditor({ id, name, phone, category }: { id: number; name: string; phone: string | null; category: string }) {
  const router = useRouter();
  const [form, setForm] = useState({ name, phone: phone ?? "", category });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const save = async () => {
    setBusy(true); setMessage("");
    const data = await send(`/api/crm/contacts/${id}`, "PATCH", form);
    setBusy(false);
    setMessage(data.ok ? "ذخیره شد." : data.error ?? "خطا");
    if (data.ok) router.refresh();
  };
  return (
    <div className="grid gap-3 md:grid-cols-3">
      <Field label="نام"><TextInput value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full" /></Field>
      <Field label="موبایل"><TextInput dir="ltr" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full font-num" /></Field>
      <Field label="دسته‌بندی">
        <SelectInput value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full">
          {CRM_CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
        </SelectInput>
      </Field>
      <div className="flex items-center gap-3 md:col-span-3">
        <button type="button" disabled={busy} onClick={save} className="btn btn-primary btn-sm">ذخیرهٔ مشخصات</button>
        {message ? <span className="text-xs text-base-content/70">{message}</span> : null}
      </div>
    </div>
  );
}

export function DeleteContactButton({ id }: { id: number }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className="btn btn-error btn-outline btn-sm"
      onClick={async () => {
        if (!confirm("این مشتری و یادداشت‌هایش حذف شود؟")) return;
        const data = await send(`/api/crm/contacts/${id}`, "DELETE");
        if (data.ok) router.push("/dashboard/crm/contacts");
      }}
    >
      <Icon name="Trash" size={14} /> حذف مشتری
    </button>
  );
}

export function LinkForm({ contactId, properties, caseFiles }: {
  contactId: number;
  properties: { id: number; title: string }[];
  caseFiles: { id: number; title: string }[];
}) {
  const router = useRouter();
  const [propertyId, setPropertyId] = useState(properties[0]?.id ?? 0);
  const [caseFileId, setCaseFileId] = useState(caseFiles[0]?.id ?? 0);
  const [error, setError] = useState("");
  const attach = async (body: Record<string, number>) => {
    setError("");
    const data = await send(`/api/crm/contacts/${contactId}/links`, "POST", body);
    if (data.ok) router.refresh(); else setError(data.error ?? "خطا");
  };
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <div className="flex gap-2">
        <SelectInput value={propertyId} onChange={(e) => setPropertyId(Number(e.target.value))} className="flex-1" disabled={!properties.length}>
          {properties.length ? properties.map((p) => <option key={p.id} value={p.id}>{p.title}</option>) : <option value={0}>آگهی‌ای ندارید</option>}
        </SelectInput>
        <button type="button" disabled={!propertyId} onClick={() => attach({ propertyId })} className="btn btn-outline btn-sm">افزودن آگهی</button>
      </div>
      <div className="flex gap-2">
        <SelectInput value={caseFileId} onChange={(e) => setCaseFileId(Number(e.target.value))} className="flex-1" disabled={!caseFiles.length}>
          {caseFiles.length ? caseFiles.map((c) => <option key={c.id} value={c.id}>{c.title}</option>) : <option value={0}>فایل مشتری ندارید</option>}
        </SelectInput>
        <button type="button" disabled={!caseFileId} onClick={() => attach({ caseFileId })} className="btn btn-outline btn-sm">افزودن فایل</button>
      </div>
      {error ? <p className="text-xs text-error md:col-span-2">{error}</p> : null}
    </div>
  );
}

export function DetachButton({ contactId, propertyId, caseFileId }: { contactId: number; propertyId?: number; caseFileId?: number }) {
  const router = useRouter();
  return (
    <button
      type="button"
      aria-label="حذف پیوند"
      className="btn btn-ghost btn-xs text-error"
      onClick={async () => {
        const data = await send(`/api/crm/contacts/${contactId}/links`, "DELETE", propertyId ? { propertyId } : { caseFileId });
        if (data.ok) router.refresh();
      }}
    >
      <Icon name="CloseCircle" size={14} />
    </button>
  );
}

export function ActivityForm({ contactId }: { contactId: number }) {
  const router = useRouter();
  const [kind, setKind] = useState<string>("note");
  const [body, setBody] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const needsDue = kind === "meeting";
  const submit = async () => {
    setBusy(true); setError("");
    const data = await send(`/api/crm/contacts/${contactId}/activities`, "POST", { kind, body, dueAt: dueAt || undefined });
    setBusy(false);
    if (data.ok) { setBody(""); setDueAt(""); router.refresh(); } else setError(data.error ?? "خطا");
  };
  return (
    <div className="space-y-3">
      <div className="grid gap-3 md:grid-cols-3">
        <Field label="نوع">
          <SelectInput value={kind} onChange={(e) => setKind(e.target.value)} className="w-full">
            {ACTIVITY_KINDS.map((k) => <option key={k.key} value={k.key}>{k.label}</option>)}
          </SelectInput>
        </Field>
        {kind !== "note" ? (
          <Field label={needsDue ? "زمان قرار (تهران)" : "زمان آلارم پیامکی (اختیاری)"}>
            <TextInput type="datetime-local" value={dueAt} onChange={(e) => setDueAt(e.target.value)} className="w-full" />
          </Field>
        ) : null}
      </div>
      <TextareaInput rows={3} value={body} onChange={(e) => setBody(e.target.value)} placeholder="متن یادداشت، کار یا موضوع قرار" className="w-full" />
      {error ? <p className="text-xs text-error">{error}</p> : null}
      <button type="button" disabled={busy || !body.trim() || (needsDue && !dueAt)} onClick={submit} className="btn btn-primary btn-sm">
        {busy ? "در حال ثبت..." : "ثبت"}
      </button>
    </div>
  );
}

export function ActivityRow({ id, done }: { id: number; done: boolean }) {
  const router = useRouter();
  return (
    <div className="flex items-center gap-2">
      <input
        type="checkbox"
        aria-label="انجام شد"
        checked={done}
        className="checkbox checkbox-sm checkbox-primary"
        onChange={async (e) => {
          const data = await send(`/api/crm/activities/${id}`, "PATCH", { done: e.target.checked });
          if (data.ok) router.refresh();
        }}
      />
      <button
        type="button"
        aria-label="حذف"
        className="btn btn-ghost btn-xs text-error"
        onClick={async () => {
          if (!confirm("این یادداشت حذف شود؟")) return;
          const data = await send(`/api/crm/activities/${id}`, "DELETE");
          if (data.ok) router.refresh();
        }}
      >
        <Icon name="Trash" size={13} />
      </button>
    </div>
  );
}

