import { notify } from "@/lib/notifications";
import { sendTemplateSms } from "@/lib/sms";

export type AlertSms = { key: string; vars: Record<string, string | number> };

/**
 * One alert = an in-app notification (plus web push when subscribed) and, when asked, an SMS.
 * The SMS text comes from a row in `sms_templates` (see migration 20261225_viewings_and_crm.sql),
 * never from code. Failures never break the request that triggered them.
 */
export async function alertUser(opts: {
  userId: number;
  phone?: string | null;
  kind: string;
  title: string;
  body: string;
  url?: string;
  sms?: AlertSms;
}): Promise<void> {
  await notify({ userId: opts.userId, kind: opts.kind, title: opts.title, body: opts.body, url: opts.url }).catch(() => undefined);
  if (opts.sms && opts.phone) {
    await sendTemplateSms(opts.sms.key, opts.phone, opts.sms.vars).catch(() => undefined);
  }
}
