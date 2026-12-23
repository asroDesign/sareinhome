import { db } from "@/db";
import { categories, properties } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { toFa } from "@/lib/format";
import { Card, PageHeader, TD, TH, Table } from "../_ui";
import CategoryForm from "./CategoryForm";
import CategoryActions from "./CategoryActions";
import { OptimizedImage } from "@/components/OptimizedImage";
import { Icon, type IconProps } from "@/components/Icon";

export const dynamic = "force-dynamic";

export default async function CategoriesAdminPage() {
  const rows = await db
    .select({
      id: categories.id,
      slug: categories.slug,
      name: categories.name,
      dealType: categories.dealType,
      icon: categories.icon,
      coverImage: categories.coverImage,
      count: sql<number>`(select count(*)::int from properties where category_id = ${categories.id})`,
    })
    .from(categories)
    .orderBy(categories.id);

  void properties;
  void eq;

  return (
    <div className="space-y-6">
      <PageHeader title="مدیریت دسته‌بندی‌ها" icon="Category2" subtitle={`${toFa(rows.length)} دسته فعال`} />

      <Card>
        <div className="mb-3 font-medium text-base-content">افزودن دسته جدید</div>
        <CategoryForm />
      </Card>

      <Table
        head={
          <tr>
            <TH>#</TH>
            <TH>آیکون</TH>
            <TH>عنوان</TH>
            <TH>Slug</TH>
            <TH>نوع معامله</TH>
            <TH>تصویر</TH>
            <TH>تعداد آگهی</TH>
            <TH>عملیات</TH>
          </tr>
        }
      >
        {rows.map((c) => (
          <tr key={c.id} className="hover:bg-base-200/60">
            <TD className="font-num text-base-content/60">{toFa(c.id)}</TD>
            <TD><Icon name={categoryIcon(c.slug)} size={19} className="text-primary" /></TD>
            <TD className="font-medium text-base-content">{c.name}</TD>
            <TD className="font-mono text-xs text-base-content/60">{c.slug}</TD>
            <TD>{dealBadge(c.dealType)}</TD>
            <TD>{c.coverImage ? <OptimizedImage src={c.coverImage} alt={`تصویر ${c.name}`} width={64} height={48} sizes="64px" className="h-12 w-16 rounded-field object-cover" /> : <span className="text-xs text-base-content/65">—</span>}</TD>
            <TD className="font-num text-base-content/70">{toFa(c.count)}</TD>
            <TD><CategoryActions id={c.id} initial={{ name: c.name, slug: c.slug, dealType: c.dealType, icon: categoryIcon(c.slug), coverImage: c.coverImage ?? "" }} /></TD>
          </tr>
        ))}
      </Table>
    </div>
  );
}

function dealBadge(t: string) {
  const map: Record<string, { c: string; t: string }> = {
    sale: { c: "bg-primary/10 text-primary", t: "فروش" },
    rent: { c: "bg-info/10 text-info", t: "اجاره" },
    mortgage: { c: "bg-info/10 text-info", t: "رهن کامل" },
    daily: { c: "bg-warning/10 text-warning", t: "روزانه" },
    preSale: { c: "bg-error/10 text-error", t: "پیش‌فروش" },
  };
  const m = map[t] ?? { c: "bg-base-200 text-base-content", t };
  return <span className={`rounded-field px-2 py-0.5 text-2xs font-medium ${m.c}`}>{m.t}</span>;
}

function categoryIcon(slug: string): IconProps["name"] {
  if (slug.includes("apartment") || slug.includes("penthouse")) return "Buildings2";
  if (slug.includes("land") || slug.includes("garden") || slug.includes("farm")) return "LandPlot";
  if (slug.includes("shop") || slug.includes("office") || slug.includes("industrial") || slug.includes("hotel")) return "Buildings2";
  return "House2";
}
