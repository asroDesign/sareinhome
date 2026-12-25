import { notify } from "@/lib/notifications";
import { sendSms } from "@/lib/sms";

/**
 * One alert = an in-app notification (plus web push when subscribed) and,
 * when asked, an SMS. Failures never break the request that triggered them.
 */
export async function alertUser(opts: {
  userId: number;
  phone?: string | null;
  kind: string;
  title: string;
  body: string;
  url?: string;
  sms?: boolean;
}): Promise<void> {
  await notify({ userId: opts.userId, kind: opts.kind, title: opts.title, body: opts.body, url: opts.url }).catch(() => undefined);
  if (opts.sms && opts.phone) {
    await sendSms({ phone: opts.phone, body: `${opts.title}\n${opts.body}` }).catch(() => undefined);
  }
}
