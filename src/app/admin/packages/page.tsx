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
        <div className="mb-3 font-medium text-base-content">افزودن پکیج جدید</div>
        <PackageEditor mode="create" />
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {list.map((p) => (
          <div key={p.id} className="rounded-box shadow-md bg-base-100 p-5">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <div className="text-lg font-semibold text-base-content">{p.name}</div>
                <div className="mt-1 text-xs text-base-content/60 font-mono">{p.slug}</div>
              </div>
              <div className="text-left">
                <div className="text-xl font-semibold text-base-content font-num">{p.price === 0 ? "رایگان" : formatPrice(p.price)}</div>
                <div className="text-2xs text-base-content/60">{toFa(p.durationDays)} روز اعتبار</div>
              </div>
            </div>
            <PackageEditor mode="edit" pkg={p} />
          </div>
        ))}
      </div>
    </div>
  );
}
