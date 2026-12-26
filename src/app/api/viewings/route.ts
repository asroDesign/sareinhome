import { NextResponse } from "next/server";
import { and, eq, gt, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { properties, propertyViews, propertyViewings, users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { alertUser } from "@/lib/alerts";
import { formatTehran, parseTehranDateTime } from "@/lib/viewings";
import { propertyHref } from "@/lib/property-url";

export const dynamic = "force-dynamic";

const ACTIVE = ["requested", "confirmed"];

// POST { propertyId, scheduledAt: "YYYY-MM-DDTHH:mm" (Tehran time), note? }
export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "برای ثبت قرار بازدید وارد شوید." }, { status: 401 });

  const data = (await req.json().catch(() => null)) as { propertyId?: number; scheduledAt?: unknown; note?: unknown } | null;
  const propertyId = Number(data?.propertyId);
  if (!Number.isSafeInteger(propertyId) || propertyId < 1) return NextResponse.json({ ok: false, error: "آگهی نامعتبر است." }, { status: 400 });

  const when = parseTehranDateTime(data?.scheduledAt);
  if (!when) return NextResponse.json({ ok: false, error: "زمان بازدید را انتخاب کنید." }, { status: 400 });
  const now = Date.now();
  if (when.getTime() < now + 30 * 60_000) return NextResponse.json({ ok: false, error: "زمان بازدید باید حداقل ۳۰ دقیقه بعد از اکنون باشد." }, { status: 400 });
  if (when.getTime() > now + 60 * 86_400_000) return NextResponse.json({ ok: false, error: "قرار بازدید تا ۶۰ روز آینده قابل ثبت است." }, { status: 400 });

  const note = typeof data?.note === "string" ? data.note.trim().slice(0, 500) : "";

  const [property] = await db
    .select({ id: properties.id, title: properties.title, slug: properties.slug, userId: properties.userId, status: properties.status, expiresAt: properties.expiresAt })
    .from(properties)
    .where(eq(properties.id, propertyId))
    .limit(1);
  const live = property && property.status === "published" && (!property.expiresAt || property.expiresAt > new Date());
  if (!property || !live || !property.userId) return NextResponse.json({ ok: false, error: "این آگهی برای قرار بازدید در دسترس نیست." }, { status: 404 });
  if (property.userId === user.id) return NextResponse.json({ ok: false, error: "نمی‌توانید برای آگهی خودتان قرار بازدید بگذارید." }, { status: 400 });

  const [dup] = await db
    .select({ id: propertyViewings.id })
    .from(propertyViewings)
    .where(and(eq(propertyViewings.propertyId, propertyId), eq(propertyViewings.requesterId, user.id), inArray(propertyViewings.status, ACTIVE), gt(propertyViewings.scheduledAt, new Date())))
    .limit(1);
  if (dup) return NextResponse.json({ ok: false, error: "یک قرار بازدید فعال برای این آگهی دارید." }, { status: 409 });

  const [row] = await db
    .insert(propertyViewings)
    .values({ propertyId, requesterId: user.id, ownerId: property.userId, scheduledAt: when, note: note || null })
    .returning({ id: propertyViewings.id });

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

  return NextResponse.json({ ok: true, id: row.id, propertyHref: propertyHref(property.slug) });
}

// GET — viewings where the current user is the visitor or the listing owner
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "وارد شوید." }, { status: 401 });
  const rows = await db.execute(sql`
    select v.id, v.status, v.scheduled_at, v.note, v.requester_id, v.owner_id, p.title, p.slug
    from property_viewings v join properties p on p.id = v.property_id
    where v.requester_id = ${user.id} or v.owner_id = ${user.id}
    order by v.scheduled_at desc limit 200
  `);
  return NextResponse.json({ ok: true, items: rows.rows });
}
