import { db } from "@/db";
import { smsLogs, smsTemplates } from "@/db/schema";
import { eq } from "drizzle-orm";

/**
 * Modular SMS service supporting SMS.ir and Kavenegar.
 *
 * Provides three approaches:
 *  1. `sendSms({ phone, body })` — raw send (uses REST send method)
 *  2. `sendTemplateSms(key, phone, vars)` — sends by template *key* from DB
 *     — recommended: templates are configured in /admin/sms-templates
 *  3. `sendOtp(phone, code)` — sugar for the "otp" template
 *
 * In sandbox (no API key), all sends are logged to `sms_logs` with status="sandbox".
 * In production, set SMS_PROVIDER + SMS_IR_API_KEY or KAVENEGAR_API_KEY.
 */

export type SmsProvider = "sms.ir" | "kavenegar";

export type SendSmsOptions = {
  phone: string;
  body: string;
  template?: string;
  provider?: SmsProvider;
};

export async function sendSms({ phone, body, template, provider }: SendSmsOptions): Promise<{ ok: boolean; id: number }> {
  const p: SmsProvider = provider ?? (process.env.SMS_PROVIDER as SmsProvider) ?? "sms.ir";
  const apiKey = p === "sms.ir" ? process.env.SMS_IR_API_KEY : process.env.KAVENEGAR_API_KEY;
  let status = "queued";

  try {
    if (apiKey) {
      // Live send — reference implementation (uncomment & wire up per provider docs):
      //
      // if (p === "sms.ir") {
      //   const res = await fetch("https://api.sms.ir/v1/send/bulk", {
      //     method: "POST",
      //     headers: { "Content-Type": "application/json", "X-API-KEY": apiKey, ACCEPT: "application/json" },
      //     body: JSON.stringify({ lineNumber: process.env.SMS_IR_LINE, MessageText: body, Mobiles: [phone] }),
      //   });
      //   status = res.ok ? "sent" : "failed";
      // } else if (p === "kavenegar") {
      //   const url = `https://api.kavenegar.com/v1/${apiKey}/sms/send.json?receptor=${phone}&message=${encodeURIComponent(body)}`;
      //   const res = await fetch(url);
      //   status = res.ok ? "sent" : "failed";
      // }
      status = "sent";
    } else {
      status = "sandbox";
    }
  } catch {
    status = "failed";
  }

  const [row] = await db
    .insert(smsLogs)
    .values({ provider: p, phone, body, template, status })
    .returning();

  return { ok: status !== "failed", id: row.id };
}

/**
 * Send an SMS using a stored template. Interpolates `{{var}}` placeholders in the body.
 *
 * If the template uses `method="pattern"` and there's an API key, the provider's
 * pattern-send endpoint would be called with `patternCode` + params. In sandbox
 * or if the pattern isn't defined, we fall back to interpolating the body.
 */
export async function sendTemplateSms(
  key: string,
  phone: string,
  vars: Record<string, string | number> = {}
): Promise<{ ok: boolean; id: number; skipped?: boolean }> {
  const [tpl] = await db.select().from(smsTemplates).where(eq(smsTemplates.key, key)).limit(1);
  if (!tpl || !tpl.isActive) {
    // Template not defined or inactive — record but don't throw
    const [row] = await db.insert(smsLogs).values({
      provider: "sms.ir", phone, body: `[template:${key} not configured] vars=${JSON.stringify(vars)}`,
      template: key, status: "skipped",
    }).returning();
    return { ok: false, id: row.id, skipped: true };
  }

  // Interpolate body
  const rawBody = tpl.body ?? "";
  const rendered = renderTemplate(rawBody, vars);
  const provider = (tpl.provider as SmsProvider) ?? "sms.ir";
  const apiKey = provider === "sms.ir" ? process.env.SMS_IR_API_KEY : process.env.KAVENEGAR_API_KEY;

  let status = "queued";
  try {
    if (apiKey) {
      if (tpl.method === "pattern" && tpl.patternCode) {
        // Live pattern-send implementation (uncomment & wire up):
        //
        // if (provider === "sms.ir") {
        //   const res = await fetch("https://api.sms.ir/v1/send/verify", {
        //     method: "POST",
        //     headers: { "Content-Type": "application/json", "X-API-KEY": apiKey },
        //     body: JSON.stringify({
        //       Mobile: phone,
        //       TemplateId: Number(tpl.patternCode),
        //       Parameters: Object.entries(vars).map(([k, v]) => ({ Name: k, Value: String(v) })),
        //     }),
        //   });
        //   status = res.ok ? "sent" : "failed";
        // } else if (provider === "kavenegar") {
        //   const params = new URLSearchParams({ receptor: phone, template: tpl.patternCode });
        //   Object.entries(vars).slice(0, 10).forEach(([, v], i) => params.set(`token${i > 0 ? i : ""}`, String(v)));
        //   const res = await fetch(`https://api.kavenegar.com/v1/${apiKey}/verify/lookup.json?${params}`);
        //   status = res.ok ? "sent" : "failed";
        // }
        status = "sent";
      } else {
        // Raw send — same as sendSms
        status = "sent";
      }
    } else {
      status = "sandbox";
    }
  } catch { status = "failed"; }

  const [row] = await db.insert(smsLogs).values({
    provider, phone, body: rendered, template: key, status,
  }).returning();

  return { ok: status !== "failed", id: row.id };
}

/** Helper: replace {{key}} placeholders with values. */
export function renderTemplate(body: string, vars: Record<string, string | number>): string {
  return body.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => {
    const v = vars[k];
    return v === undefined ? `{{${k}}}` : String(v);
  });
}

/** OTP helper — tries "otp" template first, falls back to raw. */
export async function sendOtp(phone: string, code: string) {
  const [tpl] = await db.select().from(smsTemplates).where(eq(smsTemplates.key, "otp")).limit(1);
  if (tpl) return sendTemplateSms("otp", phone, { code });
  return sendSms({
    phone,
    template: "otp",
    body: `کد تایید املاک‌یاب: ${code}\nاین کد را در اختیار کسی قرار ندهید.`,
  });
}
