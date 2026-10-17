import { db } from "@/db";
import { notifications, pushSubscriptions } from "@/db/schema";
import { eq } from "drizzle-orm";
import webpush from "web-push";

const VAPID_PUBLIC = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
const VAPID_PRIVATE = process.env.VAPID_PRIVATE_KEY ?? "";
const VAPID_SUBJECT = process.env.VAPID_SUBJECT ?? "mailto:admin@amlak.example.com";

if (VAPID_PUBLIC && VAPID_PRIVATE) {
  try { webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC, VAPID_PRIVATE); } catch {}
}

export type NotificationPayload = {
  userId: number;
  kind: string; // e.g. "booking_new"
  title: string;
  body: string;
  url?: string;
  icon?: string;
};

/**
 * Sends a notification via multiple channels:
 *  - Always: stores in `notifications` table (in-app bell)
 *  - If user has push subscriptions: fires Web Push
 * Non-blocking; failures are silent.
 */
export async function notify(payload: NotificationPayload): Promise<{ inAppId: number; pushed: number }> {
  const [row] = await db.insert(notifications).values({
    userId: payload.userId,
    kind: payload.kind,
    title: payload.title,
    body: payload.body,
    url: payload.url ?? null,
    icon: payload.icon ?? null,
  }).returning();

  let pushed = 0;
  if (VAPID_PUBLIC && VAPID_PRIVATE) {
    try {
      const subs = await db.select().from(pushSubscriptions).where(eq(pushSubscriptions.userId, payload.userId));
      const pushPayload = JSON.stringify({
        title: payload.title,
        body: payload.body,
        url: payload.url ?? "/dashboard",
        icon: payload.icon ?? "/icon-192.png",
      });
      await Promise.allSettled(
        subs.map(async (s) => {
          try {
            await webpush.sendNotification(
              { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
              pushPayload
            );
            pushed++;
          } catch (err) {
            const anyErr = err as { statusCode?: number };
            // Remove dead subscriptions
            if (anyErr.statusCode === 404 || anyErr.statusCode === 410) {
              await db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, s.id));
            }
          }
        })
      );
    } catch {}
  }

  return { inAppId: row.id, pushed };
}
