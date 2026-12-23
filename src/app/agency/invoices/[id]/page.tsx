import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { agencies, orders, packages } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { formatMoney, formatPrice, toFa } from "@/lib/format";
import { formatJalali } from "@/lib/jalali";

export const dynamic = "force-dynamic";

export default async function AgencyInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id < 1) notFound();
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/agency/invoices/${id}`)}`);
  const [agency] = await db.select().from(agencies).where(eq(agencies.ownerId, user.id)).limit(1);
  if (!agency) notFound();
  const [order] = await db.select().from(orders).where(and(eq(orders.id, id), eq(orders.agencyId, agency.id))).limit(1);
  if (!order || order.gateway !== "cash") notFound();
  const [pkg] = order.packageId ? await db.select().from(packages).where(eq(packages.id, order.packageId)).limit(1) : [];

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <div className="text-xs font-medium text-info">صورتحساب آژانس</div>
        <h1 className="mt-2 ds-title text-base-content">صورتحساب شماره {toFa(order.id)}</h1>
        <p className="mt-2 text-sm text-base-content/60">این پیوند برای مدیر آژانس صادر شده است و جزئیات پکیج و وضعیت دریافت وجه را نشان می‌دهد.</p>
      </div>
      <section className="rounded-box shadow-md bg-base-100 p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-base-300 pb-4">
          <div><h2 className="font-medium text-base-content">{agency.name}</h2><p className="mt-1 text-xs text-base-content/60">{pkg?.name ?? "پکیج حذف‌شده"}</p></div>
          <span className={`rounded-full px-3 py-1 text-xs font-medium ${order.status === "paid" ? "bg-success/10 text-success" : order.status === "pending" ? "bg-warning/10 text-warning" : "bg-error/10 text-error"}`}>
            {order.status === "paid" ? "دریافت و ثبت شد" : order.status === "pending" ? "در انتظار دریافت نقدی" : "ناموفق"}
          </span>
        </div>
        <dl className="mt-4 space-y-3 text-sm">
          <InvoiceRow label="شماره صورتحساب" value={`#${toFa(order.id)}`} />
          <InvoiceRow label="تاریخ صدور" value={formatJalali(order.createdAt)} />
          <InvoiceRow label="مبلغ پکیج" value={formatMoney(order.amount)} />
          {order.discountAmount > 0 ? <InvoiceRow label="تخفیف" value={`− ${formatMoney(order.discountAmount)}`} /> : null}
          <InvoiceRow label="مالیات" value={formatPrice(order.tax)} />
          <InvoiceRow label="مبلغ قابل پرداخت" value={formatMoney(order.finalAmount)} strong />
        </dl>
        {order.status === "pending" ? <p className="mt-5 rounded-box bg-warning/10 p-4 text-xs leading-6 text-warning">روش انتخاب‌شده پرداخت نقدی است. پس از تحویل وجه به مدیریت سایت و ثبت دریافت آن، پکیج آژانس فعال می‌شود.</p> : null}
        {order.status === "paid" ? <p className="mt-5 rounded-box bg-success/10 p-4 text-xs leading-6 text-success">پرداخت ثبت شد. اعتبار اشتراک از بخش اشتراک آژانس قابل مشاهده است.</p> : null}
        <Link href="/agency/subscription" className="btn btn-secondary btn-outline mt-5">بازگشت به اشتراک آژانس</Link>
      </section>
    </div>
  );
}

function InvoiceRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return <div className={`flex items-center justify-between gap-4 ${strong ? "border-t border-dashed border-base-300 pt-3" : ""}`}><dt className="text-base-content/60">{label}</dt><dd className={`font-num ${strong ? "text-lg font-semibold text-primary" : "font-semibold text-base-content"}`}>{value}</dd></div>;
}
