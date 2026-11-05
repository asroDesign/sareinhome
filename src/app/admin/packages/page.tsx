import { db } from "@/db";
import { packages } from "@/db/schema";
import { asc } from "drizzle-orm";
import { formatPrice, toFa } from "@/lib/format";
import { Card, PageHeader } from "../_ui";
import PackageEditor from "./PackageEditor";

export const dynamic = "force-dynamic";

export default async function PackagesAdminPage() {
  const list = await db.select().from(packages).orderBy(asc(packages.price));

  return (
    <div className="space-y-6">
      <PageHeader title="مدیریت پکیج‌های آگهی" icon="Box1" subtitle="تعریف مدت اعتبار، امکانات و قیمت هر پکیج" />

      <Card>
        <div className="mb-3 font-bold text-slate-900">افزودن پکیج جدید</div>
        <PackageEditor mode="create" />
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {list.map((p) => (
          <div key={p.id} className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <div className="text-lg font-extrabold text-slate-900">{p.name}</div>
                <div className="mt-1 text-[11px] text-slate-500 font-mono">{p.slug}</div>
              </div>
              <div className="text-left">
                <div className="text-xl font-extrabold text-emerald-700 font-num">{p.price === 0 ? "رایگان" : formatPrice(p.price)}</div>
                <div className="text-[10px] text-slate-500">{toFa(p.durationDays)} روز اعتبار</div>
              </div>
            </div>
            <PackageEditor mode="edit" pkg={p} />
          </div>
        ))}
      </div>
    </div>
  );
}
