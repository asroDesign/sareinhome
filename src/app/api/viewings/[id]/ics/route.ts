import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { properties, propertyViewings } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const escapeText = (s: string) => s.replace(/\\/g, "\\\\").replace(/[;,]/g, (m) => `\\${m}`).replace(/\r?\n/g, "\\n");

// GET → calendar file (.ics) of a visit, for the visitor or the listing owner.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "وارد شوید." }, { status: 401 });
  const id = Number((await params).id);
  const [row] = await db
    .select({ v: propertyViewings, title: properties.title })
    .from(propertyViewings)
    .innerJoin(properties, eq(propertyViewings.propertyId, properties.id))
    .where(eq(propertyViewings.id, id))
    .limit(1);
  if (!row || (row.v.requesterId !== user.id && row.v.ownerId !== user.id)) return NextResponse.json({ ok: false, error: "پیدا نشد." }, { status: 404 });
  if (row.v.status !== "confirmed") return NextResponse.json({ ok: false, error: "فقط قرار تأیید شده قابل افزودن به تقویم است." }, { status: 409 });

  const start = row.v.scheduledAt;
  const end = new Date(start.getTime() + 60 * 60_000);
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//amlak//viewings//FA",
    "BEGIN:VEVENT",
    `UID:viewing-${row.v.id}@amlak`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${escapeText(`بازدید: ${row.title}`)}`,
    `DESCRIPTION:${escapeText(row.v.note ?? "")}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "TRIGGER:-PT1H",
    "DESCRIPTION:یادآوری بازدید",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  return new NextResponse(ics, {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="viewing-${row.v.id}.ics"` },
  });
}
