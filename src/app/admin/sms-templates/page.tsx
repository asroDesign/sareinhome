import type { Metadata } from "next";
import { db } from "@/db";
import { smsTemplates } from "@/db/schema";
import { asc } from "drizzle-orm";
import SmsTemplatesManager from "./SmsTemplatesManager";
import { Icon } from "@/components/Icon";
import { toFa } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "قالب‌های پیامک", robots: { index: false } };

export default async function SmsTemplatesPage() {
  const rows = await db.select().from(smsTemplates).orderBy(asc(smsTemplates.id));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-base-content">
          <Icon name="Sms" size={26} color="#059669" variant="Bold" />
          مدیریت قالب‌های پیامک
        </h1>
        <p className="mt-1 text-sm text-base-content/60">{toFa(rows.length)} قالب — تعریف پیامک برای رخدادهای مختلف (رزرو، استعلام، تسویه و ...)</p>
      </div>

      <div className="rounded-2xl border border-success/30 bg-gradient-to-l from-success to-secondary p-4">
        <div className="flex items-start gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-base-100">
            <Icon name="InfoCircle" size={20} color="#059669" variant="Bold" />
          </div>
          <div className="flex-1 text-xs text-success">
            <div className="font-bold">راهنمای قالب‌ها</div>
            <p className="mt-1 leading-6 text-success">
              هر قالب متعلق به یک <b>رخداد کلیدی</b> در سیستم است (مثل «تایید رزرو» یا «استعلام جدید»).
              متن پیامک می‌تواند از متغیرهای پویا مثل <code className="rounded bg-base-100 px-1 font-mono">{`{{code}}`}</code>،
              <code className="mx-1 rounded bg-base-100 px-1 font-mono">{`{{guestName}}`}</code>،
              <code className="rounded bg-base-100 px-1 font-mono">{`{{total}}`}</code> استفاده کند.
              همچنین می‌توانید کد الگو (Pattern Code) از SMS.ir یا Kavenegar را وارد کنید.
              در حالت آزمایشی (sandbox)، متن پیامک با متغیرهای واقعی جایگزین و در لاگ ثبت می‌شود.
            </p>
          </div>
        </div>
      </div>

      <SmsTemplatesManager initial={rows} />
    </div>
  );
}
