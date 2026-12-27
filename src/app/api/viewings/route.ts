import { NextResponse } from "next/server";
import { and, eq, gt, inArray } from "drizzle-orm";
import { db } from "@/db";
import { properties, propertyViewings, users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { alertUser } from "@/lib/alerts";
import { formatTehran } from "@/lib/viewings";
import { propertyHref } from "@/lib/property-url";
import { LIVE_VIEWING_STATUSES, isSlotTaken, ownerRules } from "@/lib/viewing-db";
import { parseAnyTime, validateRequestedTime } from "@/lib/viewing-slots";

export const dynamic = "force-dynamic";

// POST { propertyId, scheduledAt: ISO instant from the slot picker, or "YYYY-MM-DDTHH:mm" Tehran time, note? }
export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "برای ثبت قرار بازدید وارد شوید." }, { status: 401 });

  const data = (await req.json().catch(() => null)) as { propertyId?: number; scheduledAt?: unknown; note?: unknown } | null;
  const propertyId = Number(data?.propertyId);
  if (!Number.isSafeInteger(propertyId) || propertyId < 1) return NextResponse.json({ ok: false, error: "آگهی نامعتبر است." }, { status: 400 });

  const note = typeof data?.note === "string" ? data.note.trim().slice(0, 500) : "";

  const [property] = await db
    .select({ id: properties.id, title: properties.title, slug: properties.slug, userId: properties.userId, status: properties.status, expiresAt: properties.expiresAt })
    .from(properties)
    .where(eq(properties.id, propertyId))
    .limit(1);
  const live = property && property.status === "published" && (!property.expiresAt || property.expiresAt > new Date());
  if (!property || !live || !property.userId) return NextResponse.json({ ok: false, error: "این آگهی برای قرار بازدید در دسترس نیست." }, { status: 404 });
  if (property.userId === user.id) return NextResponse.json({ ok: false, error: "نمی‌توانید برای آگهی خودتان قرار بازدید بگذارید." }, { status: 400 });

  const when = parseAnyTime(data?.scheduledAt);
  const now = new Date();
  const rules = await ownerRules(property.userId);
  const timeError = validateRequestedTime(when, rules, now);
  if (timeError || !when) return NextResponse.json({ ok: false, error: timeError ?? "زمان بازدید را انتخاب کنید." }, { status: 400 });

  const [dup] = await db
    .select({ id: propertyViewings.id })
    .from(propertyViewings)
    .where(and(eq(propertyViewings.propertyId, propertyId), eq(propertyViewings.requesterId, user.id), inArray(propertyViewings.status, [...LIVE_VIEWING_STATUSES]), gt(propertyViewings.scheduledAt, now)))
    .limit(1);
  if (dup) return NextResponse.json({ ok: false, error: "یک قرار بازدید فعال برای این آگهی دارید." }, { status: 409 });

  let id: number;
  try {
    const [row] = await db
      .insert(propertyViewings)
      .values({ propertyId, requesterId: user.id, ownerId: property.userId, scheduledAt: when, note: note || null })
      .returning({ id: propertyViewings.id });
    id = row.id;
  } catch (err) {
    if (isSlotTaken(err)) return NextResponse.json({ ok: false, error: "این زمان همین حالا رزرو شد. یک زمان آزاد دیگر را انتخاب کنید." }, { status: 409 });
    throw err;
  }

  const [owner] = await db.select({ phone: users.phone, name: users.name }).from(users).where(eq(users.id, property.userId)).limit(1);
  await alertUser({
    userId: property.userId,
    phone: owner?.phone,
    kind: "viewing_requested",
    title: "درخواست قرار بازدید",
    body: `${user.name} برای «${property.title}» در ${formatTehran(when)} درخواست بازدید داده است. از بخش بازدیدها تأیید یا لغو کنید.`,
    url: "/dashboard/viewings",
    sms: { key: "viewing_requested", vars: { name: owner?.name ?? "", propertyTitle: property.title, when: formatTehran(when) } },
  });

  return NextResponse.json({ ok: true, id, propertyHref: propertyHref(property.slug) });
}
