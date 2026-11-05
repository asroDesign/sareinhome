"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/Icon";
import { Spinner } from "@/components/Loading";

type Tpl = {
  id: number; key: string; label: string; provider: string; method: string;
  patternCode: string | null; body: string | null; variables: string[];
  isActive: boolean; description: string | null;
};

export default function SmsTemplatesManager({ initial }: { initial: Tpl[] }) {
  const [rows, setRows] = useState<Tpl[]>(initial);
  const [activeId, setActiveId] = useState<number>(initial[0]?.id ?? 0);
  const [testPhone, setTestPhone] = useState("");
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ text: string; tone: "success" | "error" } | null>(null);

  const active = rows.find((r) => r.id === activeId) ?? rows[0];

  return (
    <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      {/* Sidebar list */}
      <div className="max-h-[75vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2">
        {rows.map((t) => {
          const isActive = t.id === activeId;
          return (
            <button
              key={t.id}
              onClick={() => { setActiveId(t.id); setTestResult(null); }}
              className={`mb-1 flex w-full items-start gap-2 rounded-xl p-3 text-right transition ${
                isActive ? "bg-emerald-50 ring-2 ring-emerald-500" : "hover:bg-slate-50"
              }`}
            >
              <span className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg ${isActive ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-600"}`}>
                <Icon name={t.isActive ? "Sms" : "SmsNotification"} size={14} color="currentColor" variant={isActive ? "Bold" : "Linear"} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="line-clamp-1 text-xs font-bold text-slate-800">{t.label}</div>
                <div className="mt-0.5 flex items-center gap-1">
                  <code className="rounded bg-white px-1 text-[9px] font-mono text-slate-500">{t.key}</code>
                  {!t.isActive ? <span className="rounded bg-slate-100 px-1 text-[9px] text-slate-500">غیرفعال</span> : null}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Editor */}
      {active ? (
        <TemplateEditor
          key={active.id}
          initial={active}
          onSaved={(updated) => setRows(rows.map((r) => (r.id === updated.id ? updated : r)))}
          testPhone={testPhone}
          setTestPhone={setTestPhone}
          testing={testing}
          setTesting={setTesting}
          testResult={testResult}
          setTestResult={setTestResult}
        />
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          هیچ قالبی موجود نیست
        </div>
      )}
    </div>
  );
}

function TemplateEditor({
  initial, onSaved, testPhone, setTestPhone, testing, setTesting, testResult, setTestResult,
}: {
  initial: Tpl;
  onSaved: (t: Tpl) => void;
  testPhone: string; setTestPhone: (s: string) => void;
  testing: boolean; setTesting: (b: boolean) => void;
  testResult: { text: string; tone: "success" | "error" } | null; setTestResult: (s: { text: string; tone: "success" | "error" } | null) => void;
}) {
  const router = useRouter();
  const [form, setForm] = useState<Tpl>(initial);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [newVar, setNewVar] = useState("");

  const upd = <K extends keyof Tpl>(k: K, v: Tpl[K]) => setForm({ ...form, [k]: v });

  // Detect placeholders in body to auto-suggest variables
  const detectedVars = useMemo(() => {
    const found = new Set<string>();
    const re = /\{\{\s*(\w+)\s*\}\}/g;
    let m;
    while ((m = re.exec(form.body ?? "")) !== null) found.add(m[1]);
    return Array.from(found);
  }, [form.body]);

  const previewVars: Record<string, string> = useMemo(() => {
    const sample: Record<string, string> = {
      code: "۱۲۳۴۵۶", guestName: "علی احمدی", hostName: "سارا محمدی",
      propertyTitle: "ویلا لوکس رامسر", checkIn: "۱۴۰۳/۰۴/۱۵",
      checkOut: "۱۴۰۳/۰۴/۱۷", nights: "۲", total: "۵٬۰۰۰٬۰۰۰",
      hostShare: "۴٬۵۰۰٬۰۰۰", bookingId: "۱۲۳", cityName: "رامسر",
      guests: "۴", offerPrice: "۳٬۵۰۰٬۰۰۰", inquiryUrl: "/host/inquiries/12",
      amount: "۲٬۰۰۰٬۰۰۰", balance: "۵٬۵۰۰٬۰۰۰", senderName: "علی",
      recipientName: "سارا", agencyName: "املاک شمال",
    };
    return sample;
  }, []);

  const rendered = useMemo(() => {
    return (form.body ?? "").replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => previewVars[k] ?? `{{${k}}}`);
  }, [form.body, previewVars]);

  const save = async () => {
    setBusy(true); setSaved(false);
    try {
      const r = await fetch(`/api/admin/sms-templates/${form.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const d = await r.json();
      if (d.ok) { setSaved(true); onSaved(d.template); router.refresh(); }
      else alert(d.error ?? "خطا");
    } finally { setBusy(false); }
  };

  const runTest = async () => {
    if (!testPhone.match(/^09\d{9}$/)) { setTestResult({ text: "شماره موبایل معتبر وارد کنید", tone: "error" }); return; }
    setTesting(true); setTestResult(null);
    try {
      const r = await fetch("/api/admin/sms-templates/test", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: form.key, phone: testPhone, vars: previewVars }),
      });
      const d = await r.json();
      if (d.ok) setTestResult({ text: d.status === "sandbox" ? "در حالت آزمایشی: در لاگ ثبت شد" : "پیامک ارسال شد", tone: "success" });
      else setTestResult({ text: d.error ?? "خطا", tone: "error" });
    } finally { setTesting(false); }
  };

  const addVar = () => {
    if (!newVar.trim() || form.variables.includes(newVar)) return;
    upd("variables", [...form.variables, newVar.trim()]);
    setNewVar("");
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-extrabold text-slate-900">{form.label}</h2>
              <label className="flex cursor-pointer items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-[11px]">
                <input type="checkbox" checked={form.isActive} onChange={(e) => upd("isActive", e.target.checked)} className="h-3 w-3 accent-emerald-600" />
                <span className={form.isActive ? "font-bold text-emerald-700" : "text-slate-500"}>{form.isActive ? "فعال" : "غیرفعال"}</span>
              </label>
            </div>
            <code className="mt-1 inline-block rounded bg-slate-50 px-2 py-0.5 text-[10px] font-mono text-slate-600">{form.key}</code>
          </div>
          <button onClick={save} disabled={busy} className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-40">
            {busy ? <Spinner size={14} /> : <Icon name="TickCircle" size={16} color="white" variant="Bold" />}
            ذخیره
          </button>
        </div>
        {form.description ? <p className="text-xs leading-6 text-slate-500">{form.description}</p> : null}
        {saved ? <div className="alert alert-success mt-2 py-2 text-xs"><Icon name="TickCircle" size={14} /> تغییرات ذخیره شد</div> : null}
      </div>

      {/* Provider & method */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-3 text-sm font-bold text-slate-900">تنظیمات ارائه‌دهنده</div>
        <div className="grid gap-3 md:grid-cols-3">
          <label className="block">
            <span className="mb-1 block text-[11px] font-bold text-slate-700">ارائه‌دهنده</span>
            <select value={form.provider} onChange={(e) => upd("provider", e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
              <option value="sms.ir">SMS.ir</option>
              <option value="kavenegar">Kavenegar</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] font-bold text-slate-700">روش ارسال</span>
            <select value={form.method} onChange={(e) => upd("method", e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
              <option value="pattern">پترن (Pattern / Verify)</option>
              <option value="send">ارسال مستقیم (Send)</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] font-bold text-slate-700">
              کد پترن {form.method === "pattern" ? "(ضروری در حالت لایو)" : "(اختیاری)"}
            </span>
            <input value={form.patternCode ?? ""} onChange={(e) => upd("patternCode", e.target.value)} placeholder="مثلاً 123456" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-num" />
          </label>
        </div>
      </div>

      {/* Body */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-3 flex items-center justify-between">
          <div className="text-sm font-bold text-slate-900">متن پیامک</div>
          <div className="text-[10px] text-slate-500 font-num">{(form.body ?? "").length} / 400</div>
        </div>
        <textarea
          value={form.body ?? ""}
          onChange={(e) => upd("body", e.target.value)}
          rows={7}
          placeholder="مثلاً: کد تایید املاک‌یاب: {{code}}"
          className="w-full rounded-lg border border-slate-200 px-3 py-3 font-mono text-sm leading-7"
        />

        {/* Variables */}
        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between">
            <div className="text-[11px] font-bold text-slate-700">متغیرهای قابل استفاده</div>
            <div className="flex gap-1">
              <input value={newVar} onChange={(e) => setNewVar(e.target.value.replace(/[^a-zA-Z0-9_]/g, ""))} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addVar())} placeholder="نام متغیر (لاتین)" className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-mono" />
              <button type="button" onClick={addVar} className="rounded-lg bg-slate-800 px-2 py-1 text-[10px] font-bold text-white">+</button>
            </div>
          </div>
          <div className="flex flex-wrap gap-1">
            {form.variables.map((v) => (
              <span key={v} className="inline-flex items-center rounded-full bg-success/10 px-2 py-1 text-[10px] font-mono font-bold text-success">
                <button type="button" onClick={() => upd("body", `${form.body ?? ""}{{${v}}}`)} title="افزودن متغیر به متن">{`{{${v}}}`}</button>
                <button type="button" onClick={() => upd("variables", form.variables.filter((x) => x !== v))} className="btn btn-ghost btn-square btn-xs mr-1 h-4 w-4 min-h-0 p-0 text-error" aria-label={`حذف متغیر ${v}`}><Icon name="CloseSquare" size={11} /></button>
              </span>
            ))}
          </div>
          {detectedVars.some((v) => !form.variables.includes(v)) ? (
            <div className="alert alert-warning mt-2 py-2 text-[10px]">
              <Icon name="Lightbulb" size={14} /> در متن این متغیرها استفاده شده ولی در لیست بالا نیستند:{" "}
              {detectedVars.filter((v) => !form.variables.includes(v)).map((v) => (
                <button key={v} onClick={() => upd("variables", [...form.variables, v])} className="mx-0.5 rounded bg-amber-200 px-1 font-mono text-amber-900">
                  {`{{${v}}}`}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {/* Preview + Test */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
          <Icon name="Eye" size={16} color="#059669" />
          پیش‌نمایش
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
          <div className="mb-2 flex items-center gap-1 text-[10px] font-bold text-emerald-700">
            <Icon name="Sms" size={12} color="#059669" />
            متن نهایی با نمونه داده‌ها
          </div>
          <pre className="whitespace-pre-wrap font-mono text-xs leading-7 text-slate-800">{rendered}</pre>
        </div>

        <div className="mt-4 flex flex-wrap items-end gap-2 rounded-xl bg-slate-50 p-3">
          <label className="flex-1 min-w-[200px]">
            <span className="mb-1 block text-[10px] font-bold text-slate-500">شماره تست</span>
            <input value={testPhone} onChange={(e) => setTestPhone(e.target.value)} placeholder="09xxxxxxxxx" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-num" />
          </label>
          <button onClick={runTest} disabled={testing || !form.isActive} className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-40">
            {testing ? <Spinner size={14} /> : <Icon name="Send2" size={14} color="white" variant="Bold" />}
            ارسال تست
          </button>
        </div>
        {testResult ? <div role="status" className={`alert mt-2 py-2 text-xs ${testResult.tone === "success" ? "alert-success" : "alert-error"}`}><Icon name={testResult.tone === "success" ? "TickCircle" : "CloseCircle"} size={14} /> {testResult.text}</div> : null}
      </div>
    </div>
  );
}
