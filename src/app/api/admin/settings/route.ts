import { NextResponse } from "next/server";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { sql } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { invalidateSettingsCache } from "@/lib/settings";
import { normalizeThemeColor } from "@/lib/site-theme";

export const dynamic = "force-dynamic";

const ALLOWED_KEYS = new Set([
  "site_name", "site_tagline", "site_description", "site_logo_url",
  "site_phone", "site_email", "site_address", "site_working_hours",
  "theme_primary_color",
  "social_telegram", "social_instagram", "social_twitter", "social_linkedin",
  "booking_default_commission",
]);

export async function POST(req: Request) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ ok: false }, { status: 403 });

  const data = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!data) return NextResponse.json({ ok: false }, { status: 400 });
  if (Object.hasOwn(data, "theme_primary_color") && !normalizeThemeColor(data.theme_primary_color)) {
    return NextResponse.json({ ok: false, error: "رنگ اصلی باید کد HEX معتبر باشد." }, { status: 400 });
  }

  for (const [k, v] of Object.entries(data)) {
    if (!ALLOWED_KEYS.has(k)) continue;
    const value = k === "theme_primary_color" ? normalizeThemeColor(v) : v;
    await db.insert(settings).values({ key: k, value: value as never }).onConflictDoUpdate({
      target: settings.key,
      set: { value: sql`excluded.value` },
    });
  }
  invalidateSettingsCache();
  return NextResponse.json({ ok: true });
}
