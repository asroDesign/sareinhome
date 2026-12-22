import { db } from "@/db";
import { discountCodes, packages } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { formatPrice, toFa } from "@/lib/format";
import { Badge, Card, PageHeader, TD, TH, Table } from "../_ui";
import DiscountForm from "./DiscountForm";
import DiscountActions from "./DiscountActions";

export const dynamic = "force-dynamic";

export default async function DiscountsAdminPage() {
  const list = await db
    .select({
      d: discountCodes,
      pkgName: packages.name,
    })
    .from(discountCodes)
    .leftJoin(packages, eq(discountCodes.packageId, packages.id))
    .orderBy(desc(discountCodes.createdAt));

  const pkgs = await db.select({ id: packages.id, name: packages.name }).from(packages);

  return (
    <div className="space-y-6">
      <PageHeader title="کدهای تخفیف" icon="TicketDiscount" subtitle={`${toFa(list.length)} کد ثبت شده`} />

      <Card>
        <div className="mb-3 font-bold text-base-content">افزودن کد تخفیف جدید</div>
        <DiscountForm packages={pkgs} />
      </Card>

      <Card>
        <Table
          head={<tr><TH>#</TH><TH>کد</TH><TH>نوع</TH><TH>مقدار</TH><TH>استفاده</TH><TH>حداقل خرید</TH><TH>سقف تخفیف</TH><TH>پکیج</TH><TH>وضعیت</TH><TH>عملیات</TH></tr>}
        >
          {list.map(({ d, pkgName }) => (
            <tr key={d.id} className="hover:bg-base-200/60">
              <TD className="font-num text-base-content/60">{toFa(d.id)}</TD>
              <TD className="font-mono font-bold text-success">{d.code}</TD>
              <TD>{d.kind === "percent" ? "درصدی" : "مبلغ ثابت"}</TD>
              <TD className="font-bold font-num">{toFa(d.amount)}{d.kind === "percent" ? "٪" : " ت"}</TD>
              <TD className="font-num">{toFa(d.usedCount)}{d.usageLimit ? ` / ${toFa(d.usageLimit)}` : ""}</TD>
              <TD className="font-num text-base-content/70">{d.minPurchase ? formatPrice(d.minPurchase) : "—"}</TD>
              <TD className="font-num text-base-content/70">{d.maxDiscount ? formatPrice(d.maxDiscount) : "—"}</TD>
              <TD className="text-base-content/70">{pkgName ?? "همه"}</TD>
              <TD>{d.isActive ? <Badge color="green">فعال</Badge> : <Badge color="slate">غیرفعال</Badge>}</TD>
              <TD><DiscountActions id={d.id} isActive={d.isActive} /></TD>
            </tr>
          ))}
        </Table>
      </Card>
    </div>
  );
}
