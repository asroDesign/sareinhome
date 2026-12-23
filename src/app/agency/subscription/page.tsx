import Link from "next/link";
import { db } from "@/db";
import { agencies, orders, packages } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { Icon } from "@/components/Icon";
import { formatJalali } from "@/lib/jalali";
import { formatMoney, toFa } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AgencySubscriptionPage() {
  const user = (await getSessionUser())!;
  const [agency] = user.role === "admin"
    ? await db.select().from(agencies).limit(1)
    : await db.select().from(agencies).where(eq(agencies.ownerId, user.id)).limit(1);

  if (!agency) return null;
  const isActive = agency.subscriptionActive && (!agency.subscriptionExpiresAt || new Date(agency.subscriptionExpiresAt) > new Date());
  const [currentPackage] = agency.subscriptionPackageId ? await db.select({ name: packages.name }).from(packages).where(eq(packages.id, agency.subscriptionPackageId)).limit(1) : [];
  const invoices = await db.select({ order: orders, packageName: packages.name }).from(orders)
    .leftJoin(packages, eq(orders.packageId, packages.id))
    .where(eq(orders.agencyId, agency.id)).orderBy(desc(orders.createdAt)).limit(20);

  return (
    <div className="space-y-6">
      <h1 className="flex items-center gap-2 ds-title text-base-content">
        <Icon name="Crown1" size={26} color="#eab308" />
        اشتراک آژانس
      </h1>
      <div className={`rounded-box p-8 text-white ${isActive ? "bg-primary" : "bg-primary"}`}>
        <div className="text-xs opacity-80">وضعیت</div>
        <div className="mt-1 flex items-center gap-2 text-2xl font-semibold">
          {isActive ? <><Icon name="TickCircle" size={26} color="white" /> فعال</> : "غیرفعال"}
        </div>
        {agency.subscriptionExpiresAt ? (
          <div className="mt-2 text-sm opacity-90">اعتبار تا: <b className="font-num">{formatJalali(agency.subscriptionExpiresAt)}</b></div>
        ) : null}
        {currentPackage ? <div className="mt-2 text-sm opacity-90">پکیج فعال: <b>{currentPackage.name}</b></div> : null}
        <div className="mt-6 flex gap-2">
          <Link href="/packages" className="rounded-box bg-base-100 px-4 py-2 text-xs font-medium text-base-content">
            {isActive ? "تمدید / ارتقا" : "خرید اشتراک"}
          </Link>
          <Link href="/support" className="rounded-box border border-white/25 bg-white/10 px-4 py-2 text-xs font-medium text-white">پشتیبانی</Link>
        </div>
      </div>

      <section className="rounded-box shadow-md bg-base-100 p-5">
        <h2 className="font-semibold text-base-content">صورتحساب‌های آژانس</h2>
        <div className="mt-4 space-y-2">
          {invoices.map(({ order, packageName }) => <div key={order.id} className="flex flex-wrap items-center justify-between gap-3 rounded-box border border-base-300 p-3">
            <div><div className="text-sm font-medium text-base-content">#{toFa(order.id)} · {packageName ?? "پکیج"}</div><div className="mt-1 text-2xs text-base-content/60">{formatJalali(order.createdAt)} · {order.gateway === "cash" ? "نقدی" : "زرین‌پال"}</div></div>
            <div className="flex items-center gap-3"><span className="font-num text-sm font-medium text-base-content">{formatMoney(order.finalAmount)}</span><span className={`rounded-full px-2.5 py-1 text-2xs font-medium ${order.status === "paid" ? "bg-success/10 text-success" : order.status === "pending" ? "bg-warning/10 text-warning" : "bg-error/10 text-error"}`}>{order.status === "paid" ? "تسویه شد" : order.status === "pending" ? "در انتظار پرداخت" : "ناموفق"}</span>{order.gateway === "cash" ? <a href={`/agency/invoices/${order.id}`} className="text-xs font-medium text-info hover:underline">مشاهده</a> : null}</div>
          </div>)}
          {invoices.length === 0 ? <p className="text-sm text-base-content/60">صورتحسابی ثبت نشده است.</p> : null}
        </div>
      </section>
    </div>
  );
}
