import Link from "next/link";
import { db } from "@/db";
import { agencies, categories, cities, properties } from "@/db/schema";
import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { formatPrice, toFa } from "@/lib/format";
import { Badge, Card, EmptyState, PageHeader, TD, TH, Table } from "../_ui";
import { propertyHref } from "@/lib/property-url";
import { Icon } from "@/components/Icon";
import PropertyRowActions from "./PropertyRowActions";

export const dynamic = "force-dynamic";

type SearchParams = { q?: string; status?: string; deal?: string; page?: string };

export default async function PropertiesAdminPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? 1));
  const perPage = 20;
  const wheres: SQL[] = [];
  if (sp.q) {
    wheres.push(or(ilike(properties.title, `%${sp.q}%`), ilike(properties.description, `%${sp.q}%`))!);
  }
  if (sp.status) wheres.push(eq(properties.status, sp.status));
  if (sp.deal) wheres.push(eq(categories.dealType, sp.deal));

  const list = await db
    .select({
      id: properties.id,
      slug: properties.slug,
      title: properties.title,
      status: properties.status,
      price: properties.price,
      views: properties.views,
      isFeatured: properties.isFeatured,
      isVerified: properties.isVerified,
      createdAt: properties.createdAt,
      categoryName: categories.name,
      dealType: categories.dealType,
      cityName: cities.name,
      agencyName: agencies.name,
    })
    .from(properties)
    .innerJoin(categories, eq(properties.categoryId, categories.id))
    .leftJoin(cities, eq(properties.cityId, cities.id))
    .leftJoin(agencies, eq(properties.agencyId, agencies.id))
    .where(wheres.length ? and(...wheres) : undefined)
    .orderBy(desc(properties.createdAt))
    .limit(perPage)
    .offset((page - 1) * perPage);

  const [countRow] = await db.execute<{ c: number }>(sql`
    select count(*)::int as c from properties p
    join categories c on c.id = p.category_id
    ${sp.status ? sql`where p.status = ${sp.status}` : sql``}
  `).then((r) => r.rows);
  const total = countRow?.c ?? 0;
  const pages = Math.ceil(total / perPage);

  return (
    <div className="space-y-6">
      <PageHeader
        title="مدیریت آگهی‌ها"
        subtitle={`${toFa(total)} آگهی در سیستم`}
        action={{ href: "/admin/properties/new", label: "افزودن آگهی" }}
      />

      {/* Filters */}
      <Card>
        <form method="get" className="flex flex-wrap items-center gap-2">
          <input name="q" defaultValue={sp.q ?? ""} placeholder="جستجو در عنوان..." className="flex-1 min-w-[200px] rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          <select name="status" defaultValue={sp.status ?? ""} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
            <option value="">همه وضعیت‌ها</option>
            <option value="published">منتشر شده</option>
            <option value="pending">در انتظار</option>
            <option value="rejected">رد شده</option>
            <option value="archived">آرشیو</option>
          </select>
          <select name="deal" defaultValue={sp.deal ?? ""} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
            <option value="">همه معاملات</option>
            <option value="sale">فروش</option>
            <option value="rent">اجاره</option>
            <option value="mortgage">رهن کامل</option>
            <option value="daily">اجاره روزانه</option>
            <option value="preSale">پیش‌فروش</option>
          </select>
          <button className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white">اعمال</button>
          <Link href="/admin/properties" className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600">پاک‌سازی</Link>
        </form>
      </Card>

      {list.length === 0 ? (
        <EmptyState title="آگهی‌ای یافت نشد" icon="SearchNormal1" />
      ) : (
        <Table
          tableClassName="min-w-[980px]"
          head={
            <tr>
              <TH>#</TH>
              <TH>عنوان</TH>
              <TH>دسته</TH>
              <TH>شهر</TH>
              <TH>آژانس</TH>
              <TH>قیمت</TH>
              <TH>وضعیت</TH>
              <TH>بازدید</TH>
              <TH>عملیات</TH>
            </tr>
          }
        >
          {list.map((p) => (
            <tr key={p.id} className="hover:bg-slate-50">
              <TD className="font-num text-slate-500">{toFa(p.id)}</TD>
              <TD>
                <Link href={propertyHref(p.slug)} className="line-clamp-1 max-w-[240px] font-bold text-slate-800 hover:text-emerald-700">
                  {p.title}
                </Link>
                <div className="mt-1 flex gap-1">
                  {p.isFeatured ? <Badge color="amber"><Icon name="Star1" size={12} /> ویژه</Badge> : null}
                  {p.isVerified ? <Badge color="green"><Icon name="TickCircle" size={12} /> تایید</Badge> : null}
                </div>
              </TD>
              <TD className="text-slate-600">{p.categoryName}</TD>
              <TD className="text-slate-600">{p.cityName ?? "—"}</TD>
              <TD className="text-slate-600">{p.agencyName ?? "شخصی"}</TD>
              <TD className="font-bold text-emerald-700 font-num">{formatPrice(p.price)}</TD>
              <TD className="min-w-[7.5rem] whitespace-nowrap">{statusBadge(p.status)}</TD>
              <TD className="font-num text-slate-500">{toFa(p.views)}</TD>
              <TD>
                <PropertyRowActions id={p.id} status={p.status} isFeatured={p.isFeatured} isVerified={p.isVerified} />
              </TD>
            </tr>
          ))}
        </Table>
      )}

      {pages > 1 ? (
        <div className="flex justify-center gap-1">
          {Array.from({ length: Math.min(10, pages) }, (_, i) => i + 1).map((n) => {
            const params = new URLSearchParams();
            if (sp.q) params.set("q", sp.q);
            if (sp.status) params.set("status", sp.status);
            if (sp.deal) params.set("deal", sp.deal);
            params.set("page", String(n));
            return (
              <Link
                key={n}
                href={`/admin/properties?${params.toString()}`}
                className={`grid h-9 min-w-9 place-items-center rounded-lg px-3 text-sm font-semibold ${n === page ? "bg-emerald-600 text-white" : "border border-slate-200 bg-white text-slate-700"}`}
              >
                {toFa(n)}
              </Link>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function statusBadge(status: string) {
  const map: Record<string, { c: "green" | "amber" | "rose" | "slate"; t: string }> = {
    published: { c: "green", t: "منتشر شده" },
    pending: { c: "amber", t: "در انتظار" },
    rejected: { c: "rose", t: "رد شده" },
    archived: { c: "slate", t: "آرشیو" },
    draft: { c: "slate", t: "پیش‌نویس" },
  };
  const m = map[status] ?? { c: "slate" as const, t: status };
  return <Badge color={m.c}>{m.t}</Badge>;
}
