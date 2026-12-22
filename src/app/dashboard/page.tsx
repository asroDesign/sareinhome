import Link from "next/link";
import type { Metadata } from "next";
import { db } from "@/db";
import { properties } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { formatPrice, toFa } from "@/lib/format";
import { getSessionUser } from "@/lib/auth";
import { formatJalali } from "@/lib/jalali";
import { propertyHref } from "@/lib/property-url";
import { Panel, StatCard, StatusBadge, QuickAction, Table, TH, TD, EmptyState } from "@/components/ui";
import { StatusDonut, CHART_COLORS } from "@/components/charts";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "پنل کاربری", robots: { index: false } };

export default async function DashboardHome() {
  const user = (await getSessionUser())!;
  const myProps = await db.select().from(properties).where(eq(properties.userId, user.id)).orderBy(desc(properties.createdAt)).limit(10);
  const [{ c }] = await db.execute<{ c: number }>(sql`select count(*)::int as c from properties`).then((r) => r.rows);

  return (
    <div className="space-y-6 pb-6">
      <section className="card bg-neutral px-6 py-7 text-neutral-content shadow-sm sm:px-8 sm:py-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <div className="badge badge-primary">پیشخوان املاک‌یاب</div>
            <h1 className="mt-3 text-2xl font-black text-white sm:text-3xl">خوش آمدید، {user.name}</h1>
            <p className="mt-2 max-w-xl text-sm leading-7 text-neutral-content/70">آگهی‌ها و فعالیت‌های حساب خود را از اینجا دنبال کنید.</p>
          </div>
          <Link href="/submit" className="btn btn-sm bg-base-100 text-neutral hover:bg-base-200">ثبت آگهی جدید +</Link>
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="آگهی‌های شما" value={toFa(myProps.length)} caption="مدیریت و ویرایش" href="/dashboard/listings" icon="House2" tone="primary" />
        <StatCard label="بازدید آگهی‌ها" value={toFa(myProps.reduce((s, p) => s + (p.views ?? 0), 0))} caption="مجموع بازدیدها" href="/dashboard/listings" icon="Eye" tone="info" />
        <StatCard label="علاقه‌مندی‌ها" value={toFa(myProps.reduce((s, p) => s + (p.favoritesCount ?? 0), 0))} caption="ذخیره‌شده توسط کاربران" href="/dashboard/favorites" icon="Heart" tone="error" />
        <StatCard label="آگهی‌های سایت" value={toFa(c)} caption="جستجو در بازار" href="/properties" icon="SearchNormal1" tone="secondary" />
      </div>

      <Panel title="وضعیت آگهی‌های شما" subtitle="توزیع بر اساس وضعیت انتشار" className="max-w-xl">
        <StatusDonut centerLabel="آگهی" data={[
          { name: "منتشر شده", value: myProps.filter((p) => p.status === "published").length, color: CHART_COLORS.primary },
          { name: "در انتظار", value: myProps.filter((p) => p.status === "pending").length, color: CHART_COLORS.warning },
          { name: "آرشیو", value: myProps.filter((p) => p.status === "archived").length, color: CHART_COLORS.neutral },
          { name: "رد شده", value: myProps.filter((p) => p.status === "rejected").length, color: CHART_COLORS.error },
        ]} />
      </Panel>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,.8fr)]">
        <Panel title="آگهی‌های من" subtitle="آخرین وضعیت آگهی‌های ثبت‌شده" link={{ href: "/dashboard/listings", label: "همه آگهی‌ها" }} padding={false}>
          {myProps.length === 0 ? (
            <div className="p-6"><EmptyState title="هنوز آگهی‌ای ثبت نکرده‌اید" description="با ثبت آگهی، ملک خود را در معرض دید متقاضیان قرار دهید." action={{ href: "/submit", label: "شروع ثبت آگهی" }} /></div>
          ) : (
            <div className="overflow-x-auto">
              <Table head={<tr>{["عنوان", "قیمت", "وضعیت", "اعتبار تا", "بازدید"].map((label) => <TH key={label}>{label}</TH>)}</tr>}>
                  {myProps.map((p) => (
                    <tr key={p.id}>
                      <TD className="max-w-64"><Link href={propertyHref(p.slug)} className="line-clamp-1 font-bold text-base-content hover:text-primary">{p.title}</Link></TD>
                      <TD className="whitespace-nowrap font-bold text-success font-num">{formatPrice(p.price)}</TD>
                      <TD><StatusBadge status={p.status} /></TD>
                      <TD className="whitespace-nowrap text-base-content/65">{p.expiresAt ? formatJalali(p.expiresAt) : "—"}</TD>
                      <TD className="font-num text-base-content/70">{toFa(p.views)}</TD>
                    </tr>
                  ))}
              </Table>
            </div>
          )}
        </Panel>

        <aside className="space-y-4">
          <Panel title="دسترسی سریع">
            <div className="grid gap-2">
              <QuickAction href="/dashboard/bookings" icon="Calendar1" title="رزروهای من" hint="پیگیری وضعیت اقامت" tone="primary" />
              <QuickAction href="/dashboard/inquiries" icon="MessageQuestion" title="استعلام‌های من" hint="پیشنهادهای میزبان‌ها" tone="info" />
              <QuickAction href="/dashboard/wallet" icon="Wallet2" title="کیف پول" hint="تراکنش‌ها و موجودی" tone="accent" />
              <QuickAction href="/dashboard/settings" icon="Setting2" title="تنظیمات حساب" hint="اطلاعات و امنیت حساب" tone="neutral" />
            </div>
          </Panel>
          {user.role === "user" ? (
            <div className="alert alert-warning flex-col items-start gap-2 rounded-xl">
              <div className="text-[10px] font-bold">ویژه‌ی مالکان اقامتگاه</div>
              <div className="font-extrabold">میزبانی را شروع کنید</div>
              <p className="text-xs leading-6">درخواست پنل میزبانی بفرستید و اقامتگاه روزانه‌ی خود را مدیریت کنید.</p>
              <Link href="/host/request" className="btn btn-warning btn-sm mt-1">درخواست میزبانی</Link>
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
