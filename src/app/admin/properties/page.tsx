import Link from "next/link";
import { db } from "@/db";
import { agencies, categories, cities, properties } from "@/db/schema";
import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { formatPrice, toFa } from "@/lib/format";
import { Badge, Card, EmptyState, PageHeader, TD, TH, Table } from "../_ui";
import { propertyHref } from "@/lib/property-url";
import { Icon } from "@/components/Icon";
import PropertyRowActions from "./PropertyRowActions";
import ExpiryBulkRenew from "./ExpiryBulkRenew";
import { formatJalali } from "@/lib/jalali";
import { expiryBucket } from "@/lib/property-renewal";
import { SelectInput, TextInput } from "@/components/forms";

export const dynamic = "force-dynamic";

type SearchParams = { q?: string; status?: string; deal?: string; expiry?: string; page?: string };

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
  if (sp.expiry === "expired") wheres.push(sql`${properties.expiresAt} is not null and ${properties.expiresAt} < now()`!);
  if (sp.expiry === "soon") wheres.push(sql`${properties.expiresAt} is not null and ${properties.expiresAt} >= now() and ${properties.expiresAt} < now() + interval '7 days'`!);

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
      expiresAt: properties.expiresAt,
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
      <ExpiryBulkRenew />

      <Card>
        <form method="get" className="flex flex-wrap items-center gap-2">
          <TextInput name="q" defaultValue={sp.q ?? ""} placeholder="جستجو در عنوان..." className="min-w-0 flex-1" />
          <SelectInput name="status" defaultValue={sp.status ?? ""} className="min-w-44 shrink-0">
            <option value="">همه وضعیت‌ها</option>
            <option value="published">منتشر شده</option>
            <option value="pending">در انتظار</option>
            <option value="rejected">رد شده</option>
            <option value="archived">آرشیو</option>
          </SelectInput>
          <SelectInput name="expiry" defaultValue={sp.expiry ?? ""} className="min-w-44 shrink-0">
            <option value="">همه انقضاها</option>
            <option value="expired">منقضی‌شده</option>
            <option value="soon">کمتر از ۷ روز مانده</option>
          </SelectInput>
          <SelectInput name="deal" defaultValue={sp.deal ?? ""} className="min-w-44 shrink-0">
            <option value="">همه معاملات</option>
            <option value="sale">فروش</option>
            <option value="rent">اجاره</option>
            <option value="mortgage">رهن کامل</option>
            <option value="daily">اجاره روزانه</option>
            <option value="preSale">پیش‌فروش</option>
          </SelectInput>
          <button className="btn btn-primary shrink-0">اعمال</button>
          <Link href="/admin/properties" className="btn btn-ghost shrink-0 border border-base-300">پاک‌سازی</Link>
        </form>
      </Card>

      {list.length === 0 ? (
        <EmptyState title="آگهی‌ای یافت نشد" icon="SearchNormal1" />
      ) : (
        <Table
          tableClassName="min-w-[1080px]"
          head={
            <tr>
              <TH>#</TH>
              <TH>عنوان</TH>
              <TH>دسته / محل</TH>
              <TH>قیمت</TH>
              <TH>وضعیت</TH>
              <TH>انقضا</TH>
              <TH>بازدید</TH>
              <TH className="left-0 bg-base-100 md:sticky">عملیات</TH>
            </tr>
          }
        >
          {list.map((p) => (
            <tr key={p.id} className="hover:bg-base-200/60">
              <TD className="font-num text-base-content/60">{toFa(p.id)}</TD>
              <TD>
                <Link href={propertyHref(p.slug)} className="line-clamp-1 min-w-[150px] max-w-[220px] font-medium text-base-content hover:text-primary">
                  {p.title}
                </Link>
                <div className="mt-1 flex gap-1">
                  {p.isFeatured ? <Badge color="amber"><Icon name="Star1" size={12} /> ویژه</Badge> : null}
                  {p.isVerified ? <Badge color="green"><Icon name="TickCircle" size={12} /> تایید</Badge> : null}
                </div>
              </TD>
              <TD className="whitespace-nowrap">
                <div className="text-base-content">{p.categoryName}</div>
                <div className="mt-0.5 text-xs text-base-content/60">{p.cityName ?? "—"} · {p.agencyName ?? "شخصی"}</div>
              </TD>
              <TD className="whitespace-nowrap font-medium text-base-content font-num">{formatPrice(p.price)}</TD>
              <TD className="whitespace-nowrap">{statusBadge(p.status)}</TD>
              <TD className="whitespace-nowrap">{expiryBadge(p.expiresAt)}</TD>
              <TD className="font-num text-base-content/60">{toFa(p.views)}</TD>
              <TD className="left-0 bg-base-100 !px-3 md:sticky">
                <PropertyRowActions id={p.id} status={p.status} isFeatured={p.isFeatured} isVerified={p.isVerified} title={p.title} expiresAt={p.expiresAt ? p.expiresAt.toISOString() : null} />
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
            if (sp.expiry) params.set("expiry", sp.expiry);
            params.set("page", String(n));
            return (
              <Link
                key={n}
                href={`/admin/properties?${params.toString()}`}
                className={`grid h-9 min-w-9 place-items-center rounded-field px-3 text-sm font-semibold ${n === page ? "bg-primary text-white" : "border border-base-300 bg-base-100 text-base-content"}`}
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


function expiryBadge(expiresAt: Date | null) {
  const bucket = expiryBucket(expiresAt);
  if (bucket === "none") return <Badge color="slate">بدون انقضا</Badge>;
  if (bucket === "expired") return <Badge color="rose">منقضی‌شده</Badge>;
  const daysLeft = Math.ceil((expiresAt!.getTime() - Date.now()) / 86_400_000);
  return (
    <span className="inline-flex flex-col gap-0.5">
      <Badge color={bucket === "soon" ? "amber" : "green"}>{bucket === "soon" ? `${toFa(daysLeft)} روز مانده` : "فعال"}</Badge>
      <span className="text-2xs text-base-content/60 font-num">{formatJalali(expiresAt!)}</span>
    </span>
  );
}
