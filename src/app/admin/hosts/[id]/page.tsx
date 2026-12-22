import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { hostDocuments, hostPayoutRequests, hostProfiles, users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { formatJalali } from "@/lib/jalali";
import { Badge, Card, PageHeader } from "../../_ui";
import HostAdminControls from "./HostAdminControls";
import HostDocumentActions from "./HostDocumentActions";
import HostDocRequestForm from "./HostDocRequestForm";

export const dynamic = "force-dynamic";
export default async function AdminHostDetail({ params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser(); if (!admin || admin.role !== "admin") redirect("/login");
  const id = Number((await params).id); if (!Number.isSafeInteger(id) || id <= 0) notFound();
  const [[user], [profile], documents, payouts, balanceRows] = await Promise.all([
    db.select().from(users).where(eq(users.id, id)).limit(1),
    db.select().from(hostProfiles).where(eq(hostProfiles.hostId, id)).limit(1),
    db.select().from(hostDocuments).where(eq(hostDocuments.hostId, id)).orderBy(desc(hostDocuments.createdAt)),
    db.select().from(hostPayoutRequests).where(eq(hostPayoutRequests.hostId, id)).orderBy(desc(hostPayoutRequests.requestedAt)).limit(12),
    db.execute<{ code: string; amount: number }>(sql`select a.code, coalesce(sum(l.credit-l.debit),0)::bigint amount from finance_accounts a left join finance_lines l on l.account_id=a.id and l.counterparty_user_id=${id} where a.code in ('2101','2102','2103') group by a.code`).then((r) => r.rows),
  ]);
  if (!user || user.role !== "host") notFound();
  const p = profile ?? null;
  const values = new Map(balanceRows.map((r) => [r.code, Number(r.amount)]));
  const allProfileFields = p?.profile ?? {};
  const docsList = documents.map((doc) => <div key={doc.id} className="rounded-xl border border-base-300 p-4">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="font-bold text-base-content">{doc.title}{doc.required && <span className="text-error"> *</span>}</div><div className="mt-1 text-xs text-base-content/60">{doc.type} · {doc.fileName ?? "فایلی ثبت نشده"} · {doc.uploadedAt ? formatJalali(doc.uploadedAt, { withTime: true }) : "منتظر بارگذاری"}</div></div>
      <Badge color={doc.status === "approved" ? "green" : doc.status === "rejected" ? "rose" : doc.status === "requested" ? "amber" : "indigo"}>{docStatus(doc.status)}</Badge>
    </div>
    {doc.requestNote ? <p className="mt-2 text-xs text-base-content/70">درخواست مدیر: {doc.requestNote}{doc.blocksActivity ? " · مسدودکننده فعالیت" : ""}</p> : null}
    {doc.reviewNote ? <p className="mt-1 text-xs text-error">یادداشت بررسی: {doc.reviewNote}</p> : null}
    <div className="mt-3 flex flex-wrap items-center gap-2">{doc.fileData && <a href={`/api/host/verification/documents/${doc.id}`} target="_blank" className="rounded-lg border border-base-300 px-3 py-2 text-xs font-bold text-base-content">مشاهده مدرک</a>}
      {doc.status === "pending" && doc.fileData ? <HostDocumentActions id={doc.id} /> : null}
    </div>
  </div>);
  return <div className="space-y-5">
    <PageHeader title={p?.entityType === "legal" ? (allProfileFields.companyName || user.name) : `${allProfileFields.firstName ?? user.name} ${allProfileFields.lastName ?? ""}`} subtitle={`${user.name} · ${user.phone} · عضویت ${formatJalali(user.createdAt, { withTime: true })}`} action={{ href: "/admin/hosts", label: "بازگشت به فهرست" }} />
    <div className="grid gap-3 sm:grid-cols-3">{[["در انتظار پذیرش", values.get("2101") ?? 0], ["قابل تسویه", values.get("2102") ?? 0], ["قفل‌شده", values.get("2103") ?? 0]].map(([label, amount]) => <div key={String(label)} className="rounded-2xl border border-base-300 bg-base-100 p-4"><div className="text-xs text-base-content/60">{label}</div><div className="mt-2 font-num text-lg font-extrabold">{Number(amount).toLocaleString("fa-IR")} تومان</div></div>)}</div>
    <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
      <div className="space-y-5">
        <Card><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-bold">وضعیت پرونده</h2><p className="mt-1 text-xs text-base-content/60">{p?.entityType === "legal" ? "شخص حقوقی" : "شخص حقیقی"} · {kycLabel(p?.identityStatus ?? "incomplete")}</p></div>{p?.activityBlocked ? <Badge color="rose">فعالیت مسدود</Badge> : <Badge color="green">فعال</Badge>}</div>
          <div className="mt-4 grid gap-x-6 sm:grid-cols-2">{Object.entries(allProfileFields).map(([key, value]) => <KV key={key} label={fieldLabel(key)} value={value} />)}
            <KV label="نام صاحب حساب" value={p?.accountHolder} /><KV label="شماره حساب" value={p?.bankAccount} /><KV label="شماره شبا" value={p?.iban} ltr />
            <KV label="آخرین ویرایش پرونده" value={p?.updatedAt ? formatJalali(p.updatedAt, { withTime: true }) : "—"} /><KV label="تأیید هویت در" value={p?.verifiedAt ? formatJalali(p.verifiedAt, { withTime: true }) : "—"} />
          </div>{p?.blockReason ? <div className="mt-3 rounded-lg bg-error/10 p-3 text-xs text-error">علت توقف: {p.blockReason}</div> : null}
        </Card>
        <Card><h2 className="mb-3 font-bold">مدارک پرونده ({documents.length.toLocaleString("fa-IR")})</h2>{documents.length ? <div className="space-y-3">{docsList}</div> : <p className="text-sm text-base-content/50">مدرکی ثبت نشده است.</p>}</Card>
        <Card><h2 className="mb-3 font-bold">درخواست‌های تسویه اخیر</h2>{payouts.length ? <div className="overflow-x-auto"><table className="table table-zebra table-sm w-full min-w-[520px] text-right text-xs"><thead className="bg-base-200/60 text-base-content/60"><tr><th className="p-3">تاریخ</th><th className="p-3">مبلغ</th><th className="p-3">شبای مقصد</th><th className="p-3">وضعیت</th><th className="p-3">کد پیگیری</th></tr></thead><tbody className="divide-y divide-base-200">{payouts.map((r) => <tr key={r.id}><td className="p-3">{formatJalali(r.requestedAt, { withTime: true })}</td><td className="p-3 font-bold">{r.amount.toLocaleString("fa-IR")} تومان</td><td className="p-3" dir="ltr">{maskIban(r.iban)}</td><td className="p-3">{payoutLabel(r.status)}</td><td className="p-3">{r.trackingCode ?? "—"}</td></tr>)}</tbody></table></div> : <p className="text-sm text-base-content/50">درخواست تسویه‌ای وجود ندارد.</p>}</Card>
      </div>
      <div className="space-y-5"><Card><h2 className="mb-3 font-bold">شرایط مالی و محدودیت</h2><HostAdminControls hostId={id} identityStatus={p?.identityStatus ?? "incomplete"} commissionRate={p?.commissionRate ?? null} payoutLimit={p?.payoutLimit ?? null} blocked={p?.activityBlocked ?? true} reason={p?.blockReason ?? ""} adminNote={p?.adminNote ?? ""} /></Card>
        <Card><h2 className="mb-3 font-bold">درخواست مدرک تازه</h2><HostDocRequestForm hostId={id} /></Card>
      </div>
    </div>
  </div>;
}

function KV({ label, value, ltr = false }: { label: string; value: unknown; ltr?: boolean }) { return <div className="border-b border-base-300 py-2.5 text-sm"><div className="text-[11px] text-base-content/50">{label}</div><div dir={ltr ? "ltr" : undefined} className="mt-1 break-words font-medium text-base-content">{String(value ?? "—") || "—"}</div></div>; }
function fieldLabel(k: string) { const labels: Record<string,string> = { firstName:"نام",lastName:"نام خانوادگی",nationalCode:"کد ملی",birthDate:"تاریخ تولد",fatherName:"نام پدر",mobile:"موبایل",phone:"تلفن",postalCode:"کد پستی",address:"نشانی",companyName:"نام شرکت",companyType:"نوع شرکت",registrationNumber:"شماره ثبت",nationalId:"شناسه ملی",economicCode:"کد اقتصادی",registrationDate:"تاریخ ثبت",ceoName:"مدیرعامل",ceoNationalCode:"کد ملی مدیرعامل",signatories:"صاحبان امضای مجاز",licenseNumber:"شماره مجوز" }; return labels[k] ?? k; }
function kycLabel(v: string) { return ({ incomplete:"تکمیل نشده",submitted:"در انتظار بررسی",verified:"احراز شده",needs_info:"نیازمند اطلاعات" } as Record<string,string>)[v] ?? v; }
function docStatus(v: string) { return ({ requested:"درخواست‌شده",pending:"در انتظار بررسی",approved:"تأییدشده",rejected:"ردشده" } as Record<string,string>)[v] ?? v; }
function payoutLabel(v: string) { return ({pending:"در انتظار بررسی",paid:"پرداخت‌شده",rejected:"رد شده",cancelled:"لغو شده"} as Record<string,string>)[v] ?? v; }
function maskIban(v: string) { return `${v.slice(0,4)}••••••••••••••••${v.slice(-4)}`; }
