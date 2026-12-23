"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Spinner } from "@/components/Loading";
import { Icon } from "@/components/Icon";
import { Field, TextInput, TextareaInput } from "@/components/forms";
import { Panel } from "@/components/ui";

export default function ProfileForm({ initial }: { initial: { name: string; email: string; bio: string; avatarUrl: string } }) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  const save = async () => {
    setBusy(true);
    setSaved(false);
    try {
      const r = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const d = await r.json();
      if (d.ok) { setSaved(true); router.refresh(); }
      else alert(d.error ?? "خطا");
    } finally { setBusy(false); }
  };

  return (
    <Panel title="اطلاعات حساب" subtitle="نام، ایمیل و تصویر پروفایل خود را ویرایش کنید.">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="لینک تصویر پروفایل" className="md:col-span-2">
          <TextInput dir="ltr" value={form.avatarUrl} onChange={(e) => setForm({ ...form, avatarUrl: e.target.value })} placeholder="https://..." className="text-left" />
          {form.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={form.avatarUrl} alt="" className="mt-2 h-20 w-20 rounded-full object-cover ring-2 ring-primary/30" />
          ) : null}
        </Field>
        <Field label="نام و نام خانوادگی">
          <TextInput value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="مثلاً سارا محمدی" />
        </Field>
        <Field label="ایمیل">
          <TextInput type="email" dir="ltr" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@example.com" className="text-left" />
        </Field>
        <Field label="بیوگرافی" className="md:col-span-2">
          <TextareaInput value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} rows={3} />
        </Field>
      </div>
      <div className="mt-5 flex items-center gap-3">
        <button onClick={save} disabled={busy} className="btn btn-primary gap-2 text-sm">
          {busy ? <Spinner size={14} /> : null} ذخیره تغییرات
        </button>
        {saved ? <span className="inline-flex items-center gap-1 text-xs font-medium text-success"><Icon name="TickCircle" size={14} /> ذخیره شد</span> : null}
      </div>
    </Panel>
  );
}
