"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";

const CATEGORIES = [
  { v: "technical", l: "فنی" },
  { v: "billing", l: "مالی و پرداخت" },
  { v: "listing", l: "آگهی و ثبت" },
  { v: "account", l: "حساب کاربری" },
  { v: "other", l: "سایر" },
];
const PRIORITIES = [
  { v: "low", l: "کم" },
  { v: "normal", l: "معمولی" },
  { v: "high", l: "زیاد" },
  { v: "urgent", l: "فوری" },
];

export default function SupportForm() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [category, setCategory] = useState("technical");
  const [priority, setPriority] = useState("normal");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [done, setDone] = useState<null | { id: number }>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userName: name, userPhone: phone, category, priority, subject, body }),
      });
      const d = await r.json();
      if (d.ok) setDone({ id: d.id });
      else alert(d.error ?? "خطا");
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div className="grid place-items-center rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center">
        <div className="text-success"><Icon name="TickCircle" size={42} /></div>
        <div className="mt-3 font-bold text-emerald-800">تیکت شما ثبت شد</div>
        <div className="mt-1 text-xs text-emerald-700">شماره پیگیری: #{done.id}</div>
        <button onClick={() => { setDone(null); setSubject(""); setBody(""); }} className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white">
          ثبت تیکت جدید
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="mb-4 font-bold text-slate-900">ثبت تیکت جدید</h2>
      <div className="grid gap-3 md:grid-cols-2">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="نام و نام خانوادگی" className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
        <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="شماره موبایل" className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-num" />
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
          {CATEGORIES.map((c) => <option key={c.v} value={c.v}>{c.l}</option>)}
        </select>
        <select value={priority} onChange={(e) => setPriority(e.target.value)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
          {PRIORITIES.map((c) => <option key={c.v} value={c.v}>{c.l}</option>)}
        </select>
      </div>
      <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="موضوع تیکت" className="mt-3 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
      <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={5} placeholder="شرح مشکل یا درخواست خود را بنویسید..." className="mt-3 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
      <button
        disabled={!name || !phone || !subject || !body || loading}
        onClick={submit}
        className="mt-3 w-full rounded-xl bg-gradient-to-l from-emerald-600 to-teal-600 py-2.5 text-sm font-bold text-white disabled:opacity-40 hover:shadow-md"
      >
        {loading ? "در حال ارسال..." : <><Icon name="Ticket" size={16} /> ثبت تیکت</>}
      </button>
    </div>
  );
}
