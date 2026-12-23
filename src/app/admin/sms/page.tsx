import { db } from "@/db";
import { smsLogs } from "@/db/schema";
import { desc } from "drizzle-orm";
import { smsProviderStatus } from "@/lib/sms";
import { toFa } from "@/lib/format";
import { Badge, Card, EmptyState, PageHeader, Panel, StatCard } from "../_ui";
import SmsLogRow from "./SmsLogRow";

export const dynamic = "force-dynamic";

export default async function SmsLogsPage({ searchParams }: { searchParams: Promise<{ provider?: string; status?: string }> }) {
  const sp = await searchParams;
  const provider = sp.provider ?? "";
  const status = sp.status ?? "";
  const cfg = smsProviderStatus();

  let rows = await db.select().from(smsLogs).orderBy(desc(smsLogs.createdAt)).limit(100);
  if (provider) rows = rows.filter((r) => r.provider === provider);
  if (status) rows = rows.filter((r) => r.status === status);

  const sent = rows.filter((r) => r.status === "sent").length;
  const failed = rows.filter((r) => r.status === "failed").length;
  const skipped = rows.filter((r) => r.status === "skipped").length;
  const sandbox = rows.filter((r) => r.status === "sandbox").length;
  const unconfigured = [!cfg.smsIrConfigured ? "SMS_IR_API_KEY" : null, !cfg.kavenegarConfigured ? "KAVENEGAR_API_KEY" : null, !cfg.smsIrLineConfigured ? "SMS_IR_LINE" : null].filter(Boolean);

  return (
    <div className="space-y-6">
      <PageHeader title="لاگ پیامک‌ها" icon="Messages2" subtitle={`پیش‌فرض: ${cfg.defaultProvider}`} />

      {unconfigured.length ? (
        <div role="alert" className="alert alert-warning text-xs">
          <span>کلید(های) پیکربندی نشده: <b>{unconfigured.join("، ")}</b> — ارسال با این سرویس‌ها خطای NO_API_KEY / MISSING_LINE ثبت می‌شود.</span>
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="تعداد نمایش‌داده‌شده" value={toFa(rows.length)} tone="info" />
        <StatCard label="ارسال موفق" value={toFa(sent)} tone="success" />
        <StatCard label="ناموفق" value={toFa(failed)} tone="error" />
        <StatCard label="پرشیده / آزمایشی" value={toFa(skipped + sandbox)} tone="warning" />
      </div>

      <Card>
        <div className="mb-3 flex flex-wrap gap-2">
          {["", "sms.ir", "kavenegar"].map((p) => (
            <a key={p || "all"} href={`/admin/sms?provider=${p}&status=${status}`} className={`rounded-full px-3 py-1.5 text-xs font-medium ${provider === p ? "bg-info text-white" : "bg-base-200 text-base-content/70"}`}>
              {p || "همه سرویس‌ها"}
            </a>
          ))}
          {["", "sent", "failed", "skipped", "sandbox"].map((s) => (
            <a key={s || "all"} href={`/admin/sms?provider=${provider}&status=${s}`} className={`rounded-full px-3 py-1.5 text-xs font-medium ${status === s ? "bg-base-content text-base-100" : "bg-base-200 text-base-content/70"}`}>
              {s === "" ? "همه وضعیت‌ها" : s}
            </a>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-base-content/60">
          <Badge color="indigo">sms.ir: {cfg.smsIrConfigured ? "پیکربندی‌شده" : "پیکربندی‌نشده"}</Badge>
          <Badge color="indigo">Kavenegar: {cfg.kavenegarConfigured ? "پیکربندی‌شده" : "پیکربندی‌نشده"}</Badge>
          <Badge color="indigo">خط SMS.ir: {cfg.smsIrLineConfigured ? "تنظیم شده" : "تنظیم نشده"}</Badge>
        </div>
      </Card>

      {rows.length === 0 ? <EmptyState title="لاگی ثبت نشده است" icon="Messages2" /> : (
        <div className="space-y-2">
          {rows.map((r) => <SmsLogRow key={r.id} log={r} />)}
        </div>
      )}

      <Panel title="راهنمای رفع خطا">
        <ul className="list-disc space-y-1 pr-5 text-xs leading-6 text-base-content/70">
          <li><b>NO_API_KEY</b> — کلید API سرویس در متغیرهای محیطی تنظیم نشده است.</li>
          <li><b>MISSING_LINE</b> — برای ارسال حجمی SMS.ir مقدار <code>SMS_IR_LINE</code> تنظیم نشده است.</li>
          <li><b>INVALID_PHONE</b> — شماره موبایل معتبر ایرانی نیست (با ۰۹ شروع می‌شود).</li>
          <li><b>403 / 422</b> در Kavenegar — معمولاً کلید اشتباه یا قالب (template) نامعتبر است.</li>
          <li><b>status ≠ 1</b> در SMS.ir — پاسخ خام سرویس در بخش «پاسخ سرویس‌دهنده» نمایش داده می‌شود.</li>
          <li><b>TIMEOUT / NETWORK_ERROR</b> — اتصال به سرویس برقرار نشد؛ چند لحظه بعد دوباره تلاش کنید.</li>
        </ul>
      </Panel>
    </div>
  );
}
