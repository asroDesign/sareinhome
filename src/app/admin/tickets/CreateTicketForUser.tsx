"use client";

import { Icon } from "@/components/Icon";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SelectInput, TextInput, TextareaInput } from "@/components/forms";
import { TICKET_DEPARTMENTS } from "@/lib/tickets";

type UserRow = { id: number; name: string; phone: string; role: string };
type StaffRow = { id: number; name: string; phone: string; role: string };

export default function CreateTicketForUser({ staff }: { staff: StaffRow[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<UserRow[]>([]);
  const [selected, setSelected] = useState<UserRow[]>([]);
  const [department, setDepartment] = useState("support");
  const [priority, setPriority] = useState("normal");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    const q = query.trim();
    if (q.length < 2) return;
    timer.current = setTimeout(async () => {
      const res = await fetch(`/api/admin/users?q=${encodeURIComponent(q)}`).catch(() => null);
      const data = (await res?.json().catch(() => null)) as { ok?: boolean; users?: UserRow[] } | null;
      setResults(data?.ok ? (data.users ?? []) : []);
    }, 300);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [query]);

  const toggle = (u: UserRow) =>
    setSelected((prev) => (prev.some((x) => x.id === u.id) ? prev.filter((x) => x.id !== u.id) : [...prev, u]));

  const submit = async () => {
    if (!selected.length || !subject.trim() || !body.trim()) return;
    setBusy(true);
    setMessage("");
    const res = await fetch("/api/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetUserIds: selected.map((u) => u.id),
        department, priority, subject: subject.trim(), body: body.trim(),
        assignedTo: assignedTo ? Number(assignedTo) : null,
      }),
    });
    const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    setBusy(false);
    if (data?.ok) {
      setSelected([]); setSubject(""); setBody(""); setAssignedTo("");
      setMessage("تیکت با موفقیت برای کاربر(ان) انتخاب‌شده ساخته شد.");
      router.refresh();
    } else {
      setMessage(data?.error ?? "خطا در ساخت تیکت");
    }
  };

  return (
    <details className="card bg-base-100 shadow-sm">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-6 py-4 text-base font-medium text-base-content"><Icon name="AddSquare" size={22} className="text-primary" /> ساخت تیکت برای کاربر (از طرف مدیر)</summary>
      <div className="space-y-3 px-4 pb-4">
        <TextInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder="جستجوی کاربر بر اساس نام یا شماره موبایل…" />
        {query.trim().length >= 2 && results.length ? (
          <div className="max-h-40 space-y-1 overflow-y-auto">
            {results.map((u) => (
              <label key={u.id} className="flex cursor-pointer items-center gap-2 rounded-field border border-base-300 px-3 py-2 text-xs">
                <input type="checkbox" checked={selected.some((x) => x.id === u.id)} onChange={() => toggle(u)} className="checkbox checkbox-xs" />
                <span className="font-medium">{u.name}</span>
                <span className="text-base-content/60">{u.phone}</span>
                <span className="text-base-content/65">{u.role}</span>
              </label>
            ))}
          </div>
        ) : null}
        {selected.length ? (
          <div className="flex flex-wrap gap-1.5">
            {selected.map((u) => (
              <span key={u.id} className="badge badge-soft badge-success gap-1">
                {u.name}
                <button onClick={() => toggle(u)} className="font-medium"><Icon name="CloseLine" size={18} /></button>
              </span>
            ))}
          </div>
        ) : null}
        <div className="grid gap-3 sm:grid-cols-3">
          <SelectInput value={department} onChange={(e) => setDepartment(e.target.value)} aria-label="دپارتمان">
            {TICKET_DEPARTMENTS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
          </SelectInput>
          <SelectInput value={priority} onChange={(e) => setPriority(e.target.value)} aria-label="اولویت">
            <option value="low">کم</option><option value="normal">عادی</option><option value="high">بالا</option><option value="urgent">فوری</option>
          </SelectInput>
          <SelectInput value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)} aria-label="ارجاع به کارشناس">
            <option value="">بدون ارجاع</option>
            {staff.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.role})</option>)}
          </SelectInput>
        </div>
        <TextInput value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="موضوع تیکت" />
        <TextareaInput value={body} onChange={(e) => setBody(e.target.value)} rows={3} placeholder="متن تیکت…" />
        <button onClick={submit} disabled={busy || !selected.length || !subject.trim() || !body.trim()} className="btn btn-primary btn-sm">
          {busy ? "در حال ارسال…" : `ساخت تیکت برای ${selected.length || "—"} کاربر`}
        </button>
        {message ? <p className="text-xs font-medium text-base-content/70">{message}</p> : null}
      </div>
    </details>
  );
}
