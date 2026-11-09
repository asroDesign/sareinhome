import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/db";
import { agencies, categories, cities, properties, users } from "@/db/schema";
import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { Icon } from "@/components/Icon";
import { formatPrice, toFa } from "@/lib/format";
import { Badge, Card, EmptyState, PageHeader, TD, TH, Table } from "../_ui";
import PropertyRowActions from "../properties/PropertyRowActions";
import { propertyHref } from "@/lib/property-url";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "اقامتگاه‌های اجاره روزانه", robots: { index: false } };

export default async function DailyListingsAdminPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; city?: string }> }) {
  const sp = await searchParams;

  const wheres: SQL[] = [eq(categories.dealType, "daily")];
  if (sp.q) wheres.push(or(ilike(properties.title, `%${sp.q}%`), ilike(properties.description, `%${sp.q}%`))!);
  if (sp.status) wheres.push(eq(properties.status, sp.status));
  if (sp.city) {
    const [c] = await db.select().from(cities).where(eq(cities.slug, sp.city)).limit(1);
    if (c) wheres.push(eq(properties.cityId, c.id));
  }

  const list = await db
    .select({
      p: properties, catName: categories.name, cityName: cities.name,
      agencyName: agencies.name, hostName: users.name, hostPhone: users.phone,
    })
    .from(properties)
    .innerJoin(categories, eq(properties.categoryId, categories.id))
    .leftJoin(cities, eq(properties.cityId, cities.id))
    .leftJoin(agencies, eq(properties.agencyId, agencies.id))
    .leftJoin(users, eq(properties.userId, users.id))
    .where(and(...wheres))
    .orderBy(desc(properties.createdAt))
    .limit(200);

  const [stats] = await db.execute<{ total: number; published: number; pending: number; hosts: number }>(sql`
    select
      (select count(*)::int from properties p join categories c on c.id = p.category_id where c.deal_type = 'daily') as total,
      (select count(*)::int from properties p join categories c on c.id = p.category_id where c.deal_type = 'daily' and p.status = 'published') as published,
      (select count(*)::int from properties p join categories c on c.id = p.category_id where c.deal_type = 'daily' and p.status = 'pending') as pending,
      (select count(distinct user_id)::int from properties p join categories c on c.id = p.category_id where c.deal_type = 'daily' and user_id is not null) as hosts
  `).then((r) => r.rows);

  const allCities = await db.select().from(cities).orderBy(cities.name);

  return (
    <div className="space-y-6">
      <PageHeader title="اقامتگاه‌های اجاره روزانه" icon="House2" subtitle={`${toFa(stats?.total ?? 0)} اقامتگاه • ${toFa(stats?.hosts ?? 0)} میزبان فعال`} action={{ href: "/admin/daily-listings/new", label: "افزودن اقامتگاه" }} />

      <div className="grid gap-3 md:grid-cols-4">
        <StatCard i="Home2" l="کل اقامتگاه‌ها" v={toFa(stats?.total ?? 0)} color="from-emerald-500 to-teal-600" />
        <StatCard i="TickCircle" l="منتشر شده" v={toFa(stats?.published ?? 0)} color="from-cyan-500 to-blue-600" />
        <StatCard i="Clock" l="در انتظار تایید" v={toFa(stats?.pending ?? 0)} color="from-amber-500 to-orange-600" />
        <StatCard i="People" l="میزبان‌های فعال" v={toFa(stats?.hosts ?? 0)} color="from-rose-500 to-pink-600" />
      </div>

      <Card>
        <form method="get" className="flex flex-wrap items-center gap-2">
          <input name="q" defaultValue={sp.q ?? ""} placeholder="جستجو در عنوان..." className="flex-1 min-w-[200px] rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          <select name="status" defaultValue={sp.status ?? ""} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
            <option value="">همه وضعیت‌ها</option>
            <option value="published">منتشر شده</option>
            <option value="pending">در انتظار</option>
            <option value="archived">آرشیو</option>
          </select>
          <select name="city" defaultValue={sp.city ?? ""} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
            <option value="">همه شهرها</option>
            {allCities.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
          </select>
          <button className="flex items-center gap-1 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white">
            <Icon name="SearchNormal1" size={14} color="white" />
            اعمال
          </button>
          <Link href="/admin/daily-listings" className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600">پاک‌سازی</Link>
        </form>
      </Card>

      {list.length === 0 ? (
        <EmptyState title="اقامتگاهی یافت نشد" icon="House2" />
      ) : (
        <Card>
          <Table
            head={<tr><TH>#</TH><TH>اقامتگاه</TH><TH>شهر</TH><TH>میزبان</TH><TH>قیمت شب</TH><TH>ظرفیت</TH><TH>کمیسیون</TH><TH>وضعیت</TH><TH>عملیات</TH></tr>}
          >
            {list.map(({ p, catName, cityName, agencyName, hostName, hostPhone }) => (
              <tr key={p.id} className="hover:bg-slate-50">
                <TD className="font-num text-slate-500">{toFa(p.id)}</TD>
                <TD>
                  <div className="flex items-center gap-2">
                    <div className="h-10 w-14 shrink-0 overflow-hidden rounded bg-slate-100">
                      {p.coverImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.coverImage} alt="" className="h-full w-full object-cover" />
                      ) : null}
                    </div>
                    <div>
                      <Link href={propertyHref(p.slug)} target="_blank" className="line-clamp-1 max-w-[200px] font-bold text-slate-800 hover:text-emerald-700">{p.title}</Link>
                      <div className="text-[10px] text-slate-500">{catName}</div>
                    </div>
                  </div>
                </TD>
                <TD className="text-slate-600">{cityName ?? "—"}</TD>
                <TD>
                  {agencyName ? (
                    <div>
                      <div className="font-bold text-indigo-700">{agencyName}</div>
                      <div className="text-[10px] text-slate-500">آژانس</div>
                    </div>
                  ) : hostName ? (
                    <div>
                      <div className="font-bold text-slate-800">{hostName}</div>
                      <div className="text-[10px] text-slate-500 font-num">{hostPhone}</div>
                    </div>
                  ) : "—"}
                </TD>
                <TD className="font-bold text-emerald-700 font-num">{formatPrice(p.dailyPrice)}</TD>
                <TD className="text-xs font-num">
                  {p.maxGuests ? <div className="flex items-center gap-1"><Icon name="People" size={14} /> {toFa(p.maxGuests)}</div> : <div className="text-slate-400">—</div>}
                  {p.maxCars ? <div className="flex items-center gap-1"><Icon name="Car" size={14} /> {toFa(p.maxCars)}</div> : null}
                </TD>
                <TD className="font-bold font-num">
                  <span className="rounded-md bg-amber-50 px-2 py-1 text-[10px] text-amber-700">{toFa(p.bookingCommissionRate ?? 10)}٪</span>
                </TD>
                <TD>{statusBadge(p.status)}</TD>
                <TD><PropertyRowActions id={p.id} status={p.status} isFeatured={p.isFeatured} isVerified={p.isVerified} /></TD>
              </tr>
            ))}
          </Table>
        </Card>
      )}
    </div>
  );
}

function StatCard({ i, l, v, color }: { i: Parameters<typeof Icon>[0]["name"]; l: string; v: string; color: string }) {
  return (
    <div className={`rounded-2xl bg-gradient-to-br ${color} p-4 text-white`}>
      <div className="flex items-center justify-between">
        <Icon name={i} size={22} color="white" variant="Bold" />
        <span className="text-xs opacity-80">{l}</span>
      </div>
      <div className="mt-2 text-2xl font-extrabold font-num">{v}</div>
    </div>
  );
}

function statusBadge(status: string) {
  const map: Record<string, { c: "green" | "amber" | "rose" | "slate"; t: string }> = {
    published: { c: "green", t: "منتشر" }, pending: { c: "amber", t: "انتظار" },
    rejected: { c: "rose", t: "رد" }, archived: { c: "slate", t: "آرشیو" },
  };
  const m = map[status] ?? { c: "slate" as const, t: status };
  return <Badge color={m.c}>{m.t}</Badge>;
}
