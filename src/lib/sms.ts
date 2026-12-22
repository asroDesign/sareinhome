import { isDemoMode } from "@/lib/demo";
import { db } from "@/db";
import { smsLogs, smsTemplates } from "@/db/schema";
import { eq } from "drizzle-orm";
import { isValidIranianMobile, normalizePhone } from "@/lib/auth";

/**
 * SMS service supporting SMS.ir and Kavenegar.
 *
 *  1. `sendSms({ phone, body })` — raw send
 *  2. `sendTemplateSms(key, phone, vars)` — by template *key* from DB
 *     (method `pattern`/`verify` uses the provider pattern API,
 *      method `send` renders `{{var}}` placeholders and sends raw)
 *  3. `sendOtp(phone, code)` — sugar for the "otp" template
 *
 * Success is decided from the provider's own status, not HTTP 200 alone:
 *  - SMS.ir: `{ status: 1, ... }` is success, anything else is an error
 *    (code/message come from the body). Bulk: POST /v1/send/bulk.
 *    Pattern/verify: POST /v1/send/verify { Mobile, TemplateId, Parameters }.
 *  - Kavenegar: `{ return: { status: 200, ... }, entries: [...] }` is
 *    success; other return.status values are errors (e.g. 403 bad key,
 *    422 unknown template). Raw: GET /sms/send.json, pattern:
 *    GET /verify/lookup.json.
 *
 * Every attempt — success, provider error, config error, network/timeout —
 * is written to `sms_logs` with provider status, HTTP status, error
 * code/message and the raw response. The API key is never logged.
 */

export type SmsProvider = "sms.ir" | "kavenegar";

export type SendSmsOptions = {
  phone: string;
  body: string;
  template?: string;
  provider?: SmsProvider;
};

export type SendSmsResult = { ok: boolean; id: number; error?: string; providerStatus?: string };

type ProviderOutcome = {
  ok: boolean;
  httpStatus?: number;
  providerStatus?: string;
  providerMessageId?: string;
  errorCode?: string;
  errorMessage?: string;
  raw?: string;
};

const TIMEOUT_MS = 15_000;

function truncate(value: string, max = 2000): string {
  return value.length > max ? value.slice(0, max) : value;
}

async function readJsonSafe(res: Response): Promise<{ json: Record<string, unknown> | null; text: string }> {
  const text = await res.text().catch(() => "");
  try {
    return { json: JSON.parse(text) as Record<string, unknown>, text };
  } catch {
    return { json: null, text };
  }
}

function fetchError(e: unknown): ProviderOutcome {
  const name = e instanceof Error ? e.name : "Error";
  const message = e instanceof Error ? e.message : String(e);
  const code = name === "TimeoutError" || name === "AbortError" ? "TIMEOUT" : "NETWORK_ERROR";
  return { ok: false, errorCode: code, errorMessage: message.slice(0, 500) };
}

// ─── SMS.ir adapters ────────────────────────────────────────────────

async function sendSmsIrBulk(phone: string, body: string, apiKey: string): Promise<ProviderOutcome> {
  const lineRaw = process.env.SMS_IR_LINE?.trim();
  if (!lineRaw) {
    return { ok: false, errorCode: "MISSING_LINE", errorMessage: "SMS_IR_LINE is not configured for SMS.ir bulk sending." };
  }
  const lineNumber = /^\d+$/.test(lineRaw) ? Number(lineRaw) : lineRaw;
  try {
    const res = await fetch("https://api.sms.ir/v1/send/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-API-KEY": apiKey, Accept: "application/json" },
      body: JSON.stringify({ lineNumber, MessageText: body, Mobiles: [phone], SendDateTime: null }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const { json, text } = await readJsonSafe(res);
    const status = typeof json?.status === "number" ? json.status : undefined;
    const data = (json?.data ?? {}) as Record<string, unknown>;
    const ids = Array.isArray(data.messageIds) ? data.messageIds : [];
    return {
      ok: res.ok && (status === undefined || status === 1),
      httpStatus: res.status,
      providerStatus: status !== undefined ? String(status) : undefined,
      providerMessageId: String(ids[0] ?? data.messageId ?? "") || undefined,
      errorCode: res.ok && status === 1 ? undefined : String(status ?? res.status),
      errorMessage: typeof json?.message === "string" ? json.message : undefined,
      raw: truncate(text),
    };
  } catch (e) {
    return fetchError(e);
  }
}

async function sendSmsIrPattern(phone: string, templateId: string, vars: Record<string, string | number>, apiKey: string): Promise<ProviderOutcome> {
  const numericId = Number(templateId);
  if (!Number.isFinite(numericId) || numericId <= 0) {
    return { ok: false, errorCode: "INVALID_TEMPLATE_ID", errorMessage: `SMS.ir pattern code "${templateId}" is not a numeric template id.` };
  }
  const entries = Object.entries(vars).slice(0, 10);
  if (entries.length === 0) {
    return { ok: false, errorCode: "MISSING_PARAMETERS", errorMessage: "Pattern send requires at least one parameter." };
  }
  try {
    const res = await fetch("https://api.sms.ir/v1/send/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-API-KEY": apiKey, Accept: "application/json" },
      body: JSON.stringify({
        Mobile: phone,
        TemplateId: numericId,
        Parameters: entries.map(([Name, value]) => ({ Name, Value: String(value) })),
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const { json, text } = await readJsonSafe(res);
    const status = typeof json?.status === "number" ? json.status : undefined;
    const data = (json?.data ?? {}) as Record<string, unknown>;
    return {
      ok: res.ok && (status === undefined || status === 1),
      httpStatus: res.status,
      providerStatus: status !== undefined ? String(status) : undefined,
      providerMessageId: data.messageId !== undefined ? String(data.messageId) : undefined,
      errorCode: res.ok && status === 1 ? undefined : String(status ?? res.status),
      errorMessage: typeof json?.message === "string" ? json.message : undefined,
      raw: truncate(text),
    };
  } catch (e) {
    return fetchError(e);
  }
}

// ─── Kavenegar adapters ──────────────────────────────────────────────

function parseKavenegar(json: Record<string, unknown> | null, text: string, httpStatus: number): ProviderOutcome {
  const ret = (json?.return ?? {}) as Record<string, unknown>;
  const status = typeof ret.status === "number" ? ret.status : undefined;
  const entries = Array.isArray(json?.entries) ? (json.entries as Array<Record<string, unknown>>) : [];
  const first = entries[0] ?? {};
  const ok = httpStatus >= 200 && httpStatus < 300 && (status === undefined || status === 200);
  return {
    ok,
    httpStatus,
    providerStatus: status !== undefined ? String(status) : undefined,
    providerMessageId: first.messageid !== undefined ? String(first.messageid) : undefined,
    errorCode: ok ? undefined : String(status ?? httpStatus),
    errorMessage: ok ? undefined : typeof ret.message === "string" ? ret.message : undefined,
    raw: truncate(text),
  };
}

async function sendKavenegarRaw(phone: string, body: string, apiKey: string): Promise<ProviderOutcome> {
  const params = new URLSearchParams({ receptor: phone, message: body });
  const sender = process.env.KAVENEGAR_SENDER?.trim() || process.env.SMS_KAVENEGAR_SENDER?.trim();
  if (sender) params.set("sender", sender);
  try {
    const res = await fetch(`https://api.kavenegar.com/v1/${encodeURIComponent(apiKey)}/sms/send.json?${params}`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const { json, text } = await readJsonSafe(res);
    return parseKavenegar(json, text, res.status);
  } catch (e) {
    return fetchError(e);
  }
}

async function sendKavenegarPattern(phone: string, template: string, vars: Record<string, string | number>, apiKey: string): Promise<ProviderOutcome> {
  const params = new URLSearchParams({ receptor: phone, template });
  Object.entries(vars).slice(0, 10).forEach(([, value], i) => params.set(i === 0 ? "token" : `token${i + 1}`, String(value)));
  try {
    const res = await fetch(`https://api.kavenegar.com/v1/${encodeURIComponent(apiKey)}/verify/lookup.json?${params}`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const { json, text } = await readJsonSafe(res);
    return parseKavenegar(json, text, res.status);
  } catch (e) {
    return fetchError(e);
  }
}

// ─── Dispatch + logging ─────────────────────────────────────────────

function apiKeyFor(provider: SmsProvider): string | undefined {
  return provider === "sms.ir" ? process.env.SMS_IR_API_KEY : process.env.KAVENEGAR_API_KEY;
}

function defaultProvider(): SmsProvider {
  return process.env.SMS_PROVIDER === "kavenegar" ? "kavenegar" : "sms.ir";
}

async function logSms(args: {
  provider: SmsProvider; phone: string; body: string; template?: string; status: string;
  outcome?: ProviderOutcome;
}): Promise<number> {
  try {
    const [row] = await db.insert(smsLogs).values({
      provider: args.provider,
      phone: args.phone,
      body: args.body,
      template: args.template,
      status: args.status,
      providerStatus: args.outcome?.providerStatus,
      providerMessageId: args.outcome?.providerMessageId,
      httpStatus: args.outcome?.httpStatus,
      errorCode: args.outcome?.errorCode,
      errorMessage: args.outcome?.errorMessage,
      response: args.outcome?.raw,
    }).returning({ id: smsLogs.id });
    return row.id;
  } catch {
    return 0; // Logging must never mask the send result.
  }
}

function failResult(provider: SmsProvider, phone: string, body: string, template: string | undefined, outcome: ProviderOutcome): Promise<SendSmsResult> {
  return logSms({ provider, phone, body, template, status: "failed", outcome }).then((id) => ({
    ok: false, id, error: outcome.errorMessage ?? outcome.errorCode ?? "SMS send failed", providerStatus: outcome.providerStatus,
  }));
}

export async function sendSms({ phone, body, template, provider }: SendSmsOptions): Promise<SendSmsResult> {
  const p = provider ?? defaultProvider();
  const normalized = normalizePhone(phone);
  if (!isValidIranianMobile(normalized)) {
    const outcome: ProviderOutcome = { ok: false, errorCode: "INVALID_PHONE", errorMessage: `Invalid Iranian mobile number: "${phone}".` };
    return failResult(p, phone, body, template, outcome);
  }
  const apiKey = apiKeyFor(p);
  if (!apiKey) {
    if (isDemoMode()) {
      const id = await logSms({ provider: p, phone: normalized, body, template, status: "sandbox" });
      return { ok: true, id };
    }
    return failResult(p, normalized, body, template, {
      ok: false, errorCode: "NO_API_KEY",
      errorMessage: `${p === "sms.ir" ? "SMS_IR_API_KEY" : "KAVENEGAR_API_KEY"} is not configured.`,
    });
  }
  const outcome = p === "sms.ir" ? await sendSmsIrBulk(normalized, body, apiKey) : await sendKavenegarRaw(normalized, body, apiKey);
  if (outcome.ok) {
    const id = await logSms({ provider: p, phone: normalized, body, template, status: "sent", outcome });
    return { ok: true, id, providerStatus: outcome.providerStatus };
  }
  return failResult(p, normalized, body, template, outcome);
}

export async function sendTemplateSms(
  key: string,
  phone: string,
  vars: Record<string, string | number> = {},
): Promise<{ ok: boolean; id: number; skipped?: boolean; error?: string; providerStatus?: string }> {
  const [tpl] = await db.select().from(smsTemplates).where(eq(smsTemplates.key, key)).limit(1);
  if (!tpl || !tpl.isActive) {
    const id = await logSms({
      provider: "sms.ir", phone: normalizePhone(phone),
      body: `[template:${key} not configured] vars=${JSON.stringify(vars)}`,
      template: key, status: "skipped",
      outcome: { ok: false, errorCode: "TEMPLATE_NOT_CONFIGURED", errorMessage: `Template "${key}" is missing or inactive.` },
    });
    return { ok: false, id, skipped: true, error: "Template not configured" };
  }

  const rendered = renderTemplate(tpl.body ?? "", vars);
  const provider = (tpl.provider as SmsProvider) ?? "sms.ir";
  const normalized = normalizePhone(phone);
  if (!isValidIranianMobile(normalized)) {
    return failResult(provider, phone, rendered, key, {
      ok: false, errorCode: "INVALID_PHONE", errorMessage: `Invalid Iranian mobile number: "${phone}".`,
    });
  }
  const apiKey = apiKeyFor(provider);
  if (!apiKey) {
    if (isDemoMode()) {
      const id = await logSms({ provider, phone: normalized, body: rendered, template: key, status: "sandbox" });
      return { ok: true, id };
    }
    return failResult(provider, normalized, rendered, key, {
      ok: false, errorCode: "NO_API_KEY",
      errorMessage: `${provider === "sms.ir" ? "SMS_IR_API_KEY" : "KAVENEGAR_API_KEY"} is not configured.`,
    });
  }

  const usePattern = (tpl.method === "pattern" || tpl.method === "verify") && !!tpl.patternCode;
  const outcome = usePattern
    ? provider === "sms.ir"
      ? await sendSmsIrPattern(normalized, tpl.patternCode!, vars, apiKey)
      : await sendKavenegarPattern(normalized, tpl.patternCode!, vars, apiKey)
    : provider === "sms.ir"
      ? await sendSmsIrBulk(normalized, rendered, apiKey)
      : await sendKavenegarRaw(normalized, rendered, apiKey);

  if (outcome.ok) {
    const id = await logSms({ provider, phone: normalized, body: rendered, template: key, status: "sent", outcome });
    return { ok: true, id, providerStatus: outcome.providerStatus };
  }
  return failResult(provider, normalized, rendered, key, outcome);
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

/** Config summary for the admin SMS log page (never exposes keys). */
export function smsProviderStatus(): { defaultProvider: SmsProvider; smsIrConfigured: boolean; smsIrLineConfigured: boolean; kavenegarConfigured: boolean } {
  return {
    defaultProvider: defaultProvider(),
    smsIrConfigured: !!process.env.SMS_IR_API_KEY,
    smsIrLineConfigured: !!process.env.SMS_IR_LINE,
    kavenegarConfigured: !!process.env.KAVENEGAR_API_KEY,
  };
}
