"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { hostDocuments, hostProfiles } from "@/db/schema";
import { TextField, TextareaField } from "@/components/forms";

type Profile = typeof hostProfiles.$inferSelect;
type Document = Omit<typeof hostDocuments.$inferSelect, "fileData">;
const individualFields: [string, string][] = [
  ["firstName", "نام"], ["lastName", "نام خانوادگی"], ["nationalCode", "کد ملی"], ["birthDate", "تاریخ تولد"],
  ["mobile", "شماره موبایل"], ["phone", "تلفن ثابت"], ["postalCode", "کد پستی"], ["address", "نشانی کامل"],
];
const legalFields: [string, string][] = [
  ["companyName", "نام ثبتی شرکت"], ["companyType", "نوع شرکت"], ["registrationNumber", "شماره ثبت"], ["nationalId", "شناسه ملی شرکت"],
  ["economicCode", "کد اقتصادی"], ["ceoName", "نام مدیرعامل"], ["ceoNationalCode", "کد ملی مدیرعامل"], ["signatories", "صاحبان امضای مجاز"],
  ["phone", "تلفن شرکت"], ["postalCode", "کد پستی"], ["address", "نشانی دفتر مرکزی"],
];
const docTitles: Record<string, string> = { national_card: "کارت ملی (پشت و رو)", birth_certificate: "صفحه اول شناسنامه", official_gazette: "روزنامه رسمی شرکت", signatory_id: "مدرک هویتی صاحبان امضای مجاز", business_license: "مجوز فعالیت", bank_letter: "گواهی حساب بانکی" };

export default function HostVerificationForm({ profile, documents }: { profile: Profile | null; documents: Document[] }) {
  const router = useRouter();
  const [entityType, setEntityType] = useState<"individual" | "legal">(profile?.entityType === "legal" ? "legal" : "individual");
  const [values, setValues] = useState<Record<string, string>>(profile?.profile ?? {});
  const [accountHolder, setAccountHolder] = useState(profile?.accountHolder ?? "");
  const [bankAccount, setBankAccount] = useState(profile?.bankAccount ?? "");
  const [iban, setIban] = useState(profile?.iban ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const fields = entityType === "legal" ? legalFields : individualFields;
  const requiredTypes = entityType === "legal" ? ["official_gazette", "signatory_id"] : ["national_card", "birth_certificate"];

  const save = async (submit: boolean) => {
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/host/verification", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ entityType, profile: values, accountHolder, bankAccount, iban, submit }) });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || "ثبت اطلاعات انجام نشد.");
      setMessage(submit ? "پرونده برای بررسی مدیر ارسال شد." : "اطلاعات ذخیره شد.");
      router.refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "خطا در ارتباط با سرور."); }
    finally { setBusy(false); }
  };

  const upload = async (docId: number | undefined, type: string, file?: File) => {
    if (!file) return;
    setBusy(true); setError(""); setMessage("");
    const data = new FormData(); data.set("file", file); if (docId) data.set("docId", String(docId)); else data.set("type", type);
    try {
      const response = await fetch("/api/host/verification/documents", { method: "POST", body: data });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || "بارگذاری مدرک انجام نشد.");
      setMessage("مدرک بارگذاری شد و در انتظار بررسی است."); router.refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "خطا در بارگذاری فایل."); }
    finally { setBusy(false); }
  };

  const requested = documents.filter((d) => d.type === "other" || d.status === "requested" || d.status === "rejected");
  const requiredMissing = requiredTypes.filter((type) => !documents.some((d) => d.type === type && d.fileName && d.status !== "rejected"));
  return <div className="mx-auto max-w-4xl space-y-5">
    <header className="rounded-3xl bg-gradient-to-l bg-neutral to-success p-6 text-white">
      <p className="text-sm text-success">پرونده میزبان</p><h1 className="mt-1 text-2xl font-extrabold">احراز هویت و حساب تسویه</h1>
      <p className="mt-2 max-w-2xl text-sm leading-7 text-white/75">برای انتشار و مدیریت اقامتگاه روزانه، اطلاعات هویتی و حساب بانکی به نام شخص یا شرکت را ثبت کنید. پرونده پس از تأیید مدیر فعال می‌شود.</p>
      <div className="mt-4 inline-flex rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold">وضعیت: {statusText(profile?.identityStatus ?? "incomplete")}</div>
      {profile?.blockReason ? <div className="mt-3 rounded-xl bg-warning/20 p-3 text-sm text-warning">محدودیت فعالیت: {profile.blockReason}</div> : null}
      {profile?.adminNote ? <div className="mt-2 text-sm text-white/75">یادداشت مدیر: {profile.adminNote}</div> : null}
    </header>

    {requested.length > 0 && <section className="rounded-2xl border border-warning/30 bg-warning/10 p-5">
      <h2 className="font-bold text-warning">مدارک تکمیلی درخواستی</h2><div className="mt-3 space-y-3">{requested.map((doc) => <div key={doc.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-base-100 p-3">
        <div><b className="text-sm">{doc.title}</b><div className="mt-1 text-xs text-base-content/60">{doc.requestNote || "لطفاً مدرک را بارگذاری کنید."}{doc.blocksActivity ? " · تا بررسی مدرک، فعالیت پنل متوقف است." : ""}</div></div>
        {doc.fileName && <a href={`/api/host/verification/documents/${doc.id}`} target="_blank" className="rounded-lg border border-base-300 px-3 py-2 text-xs font-bold text-base-content">مشاهده</a>}
        {doc.status !== "pending" && doc.status !== "approved" ? <label className="cursor-pointer rounded-lg bg-warning px-3 py-2 text-xs font-bold text-white">بارگذاری فایل<input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className="hidden" disabled={busy} onChange={(e) => upload(doc.id, doc.type, e.target.files?.[0])} /></label> : doc.status === "pending" ? <span className="text-xs font-bold text-info">در انتظار بررسی</span> : <span className="text-xs font-bold text-success">تأیید شد</span>}
      </div>)}</div>
    </section>}

    <section className="rounded-2xl border border-base-300 bg-base-100 p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="font-bold text-base-content">نوع پرونده</h2><p className="mt-1 text-xs text-base-content/60">شخص حقیقی یا شخص حقوقی</p></div>
        <div className="flex rounded-xl bg-base-200 p-1"><button type="button" onClick={() => setEntityType("individual")} className={`rounded-lg px-4 py-2 text-xs font-bold ${entityType === "individual" ? "bg-base-100 text-success shadow-sm" : "text-base-content/60"}`}>شخص حقیقی</button><button type="button" onClick={() => setEntityType("legal")} className={`rounded-lg px-4 py-2 text-xs font-bold ${entityType === "legal" ? "bg-base-100 text-success shadow-sm" : "text-base-content/60"}`}>شخص حقوقی</button></div>
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">{fields.map(([key, label]) => key === "address" || key === "signatories" ? <TextareaField key={key} label={label} className="sm:col-span-2" value={values[key] ?? ""} onChange={(e) => setValues({ ...values, [key]: e.target.value })} rows={3} /> : <TextField key={key} label={label} value={values[key] ?? ""} onChange={(e) => setValues({ ...values, [key]: e.target.value })} />)}</div>
      <div className="mt-6 border-t border-base-300 pt-5"><h3 className="font-bold text-base-content">حساب تسویه</h3><p className="mt-1 text-xs text-base-content/60">وجه فقط به حساب ثبت‌شده و هم‌نام با صاحب پرونده واریز می‌شود.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-3"><TextField label="نام صاحب حساب" value={accountHolder} onChange={(e) => setAccountHolder(e.target.value)} /><TextField label="شماره حساب" value={bankAccount} onChange={(e) => setBankAccount(e.target.value)} /><TextField label="شماره شبا" value={iban} onChange={(e) => setIban(e.target.value)} dir="ltr" /></div>
      </div>
      <div className="mt-6 border-t border-base-300 pt-5"><h3 className="font-bold text-base-content">مدارک پایه</h3><p className="mt-1 text-xs text-base-content/60">مدارک دارای ستاره برای ارسال پرونده الزامی هستند. فایل PDF یا تصویر تا ۵ مگابایت.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">{(entityType === "legal" ? ["official_gazette", "signatory_id", "business_license", "bank_letter"] : ["national_card", "birth_certificate", "business_license", "bank_letter"]).map((type) => {
          const doc = documents.find((d) => d.type === type);
          const required = requiredTypes.includes(type);
          return <div key={type} className="flex items-center justify-between gap-3 rounded-xl border border-base-300 p-3"><div className="min-w-0"><b className="text-xs">{doc?.title ?? docTitles[type]}{required ? <span className="text-error"> *</span> : null}</b><div className="mt-1 truncate text-[11px] text-base-content/60">{doc?.fileName ? `${doc.fileName} · ${statusText(doc.status)}` : doc?.status === "requested" ? "مورد درخواست مدیر" : "فایلی ثبت نشده"}</div>{doc?.reviewNote ? <div className="mt-1 text-[11px] text-error">{doc.reviewNote}</div> : null}</div>
            {doc?.status === "approved" ? <span className="text-xs font-bold text-success">تأیید شد</span> : <label className="shrink-0 cursor-pointer rounded-lg border border-base-300 px-3 py-2 text-[11px] font-bold text-base-content hover:bg-base-200/60">انتخاب فایل<input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className="hidden" disabled={busy} onChange={(e) => upload(doc?.id, type, e.target.files?.[0])} /></label>}
          </div>;
        })}</div>
      </div>
      {error ? <p className="mt-4 rounded-xl bg-error/10 p-3 text-sm text-error">{error}</p> : null}{message ? <p className="mt-4 rounded-xl bg-success/10 p-3 text-sm text-success">{message}</p> : null}
      <div className="mt-5 flex flex-wrap justify-end gap-2"><button type="button" onClick={() => save(false)} disabled={busy} className="rounded-xl border border-base-300 px-4 py-2.5 text-sm font-bold text-base-content disabled:opacity-50">ذخیره پیش‌نویس</button><button type="button" onClick={() => save(true)} disabled={busy || requiredMissing.length > 0} className="rounded-xl bg-success px-5 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">{busy ? "در حال ثبت…" : "ارسال برای احراز هویت"}</button></div>
      {requiredMissing.length > 0 ? <p className="mt-2 text-left text-xs text-warning">ابتدا مدارک الزامی این نوع پرونده را بارگذاری کنید.</p> : null}
    </section>
  </div>;
}


function statusText(status: string) { return ({ incomplete: "تکمیل نشده", submitted: "در انتظار بررسی", verified: "احراز شده", needs_info: "نیازمند اطلاعات تکمیلی", requested: "درخواست تکمیل", pending: "در انتظار بررسی", approved: "تأیید شده", rejected: "نیاز به بارگذاری مجدد" } as Record<string, string>)[status] ?? status; }
