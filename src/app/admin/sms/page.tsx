import { db } from "@/db";
import { smsLogs } from "@/db/schema";
import { desc, sql } from "drizzle-orm";
import { toFa } from "@/lib/format";
import { Badge, Card, EmptyState, PageHeader, TD, TH, Table } from "../_ui";

export const dynamic = "force-dynamic";

export default async function SmsAdminPage() {
  const list = await db.select().from(smsLogs).orderBy(desc(smsLogs.createdAt)).limit(200);
  const [totals] = await db.execute<{ total: number; sms_ir: number; kavenegar: number; sent: number }>(sql`
    select
      count(*)::int as total,
      count(*) filter (where provider = 'sms.ir')::int as sms_ir,
      count(*) filter (where provider = 'kavenegar')::int as kavenegar,
      count(*) filter (where status in ('sent', 'sandbox'))::int as sent
    from sms_logs
  `).then((r) => r.rows);

  return (
    <div className="space-y-6">
      <PageHeader title="لاگ پیامک" icon="Sms" subtitle="ارسال‌های SMS.ir و Kavenegar" />

      <div className="grid gap-3 md:grid-cols-4">
        <Stat label="کل ارسال" value={toFa(totals?.total ?? 0)} color="from-secondary to-info" />
        <Stat label="SMS.ir" value={toFa(totals?.sms_ir ?? 0)} color="from-success to-secondary" />
        <Stat label="Kavenegar" value={toFa(totals?.kavenegar ?? 0)} color="from-info to-primary" />
        <Stat label="موفق" value={toFa(totals?.sent ?? 0)} color="from-warning to-accent" />
      </div>

      {list.length === 0 ? <EmptyState title="پیامکی ارسال نشده" icon="Sms" /> : (
        <Card>
          <Table
            head={<tr><TH>#</TH><TH>گیرنده</TH><TH>سرویس</TH><TH>الگو</TH><TH>متن</TH><TH>وضعیت</TH><TH>زمان</TH></tr>}
          >
            {list.map((s) => (
              <tr key={s.id}>
                <TD className="font-num text-base-content/60">{toFa(s.id)}</TD>
                <TD className="font-mono font-num text-base-content">{s.phone}</TD>
                <TD><Badge color={s.provider === "sms.ir" ? "green" : "indigo"}>{s.provider}</Badge></TD>
                <TD className="text-[11px] text-base-content/60 font-mono">{s.template ?? "—"}</TD>
                <TD className="max-w-[300px] text-[11px] text-base-content/70">{s.body}</TD>
                <TD>
                  {s.status === "sent" ? <Badge color="green">ارسال شد</Badge>
                    : s.status === "sandbox" ? <Badge color="amber">Sandbox</Badge>
                    : s.status === "failed" ? <Badge color="rose">خطا</Badge>
                    : <Badge color="slate">{s.status}</Badge>}
                </TD>
                <TD className="text-[10px] text-base-content/60 font-num">{new Date(s.createdAt).toLocaleString("fa-IR")}</TD>
              </tr>
            ))}
          </Table>
        </Card>
      )}
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className={`rounded-2xl bg-gradient-to-br ${color} p-4 text-white`}>
      <div className="text-xs opacity-80">{label}</div>
      <div className="mt-2 text-xl font-extrabold font-num">{value}</div>
    </div>
  );
}
