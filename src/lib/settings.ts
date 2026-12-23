import { db } from "@/db";
import { settings } from "@/db/schema";
import { inArray } from "drizzle-orm";
import { DEFAULT_THEME_PRIMARY, LEGACY_DEFAULT_THEME_PRIMARY, normalizeThemeColor } from "@/lib/site-theme";

export type SiteSettings = {
  siteName: string;
  siteTagline: string;
  siteDescription: string;
  siteLogoUrl: string;
  sitePhone: string;
  siteEmail: string;
  siteAddress: string;
  siteWorkingHours: string;
  themePrimaryColor: string;
  socialTelegram: string;
  socialInstagram: string;
  socialTwitter: string;
  socialLinkedin: string;
  bookingDefaultCommission: number;
};

const DEFAULTS: SiteSettings = {
  siteName: "املاک‌یاب",
  siteTagline: "سامانه جامع آگهی املاک ایران",
  siteDescription: "بزرگترین مرجع آگهی خرید، فروش، رهن، اجاره و رزرو روزانه املاک با جستجوی هوشمند و نقشه.",
  siteLogoUrl: "",
  sitePhone: "021-12345678",
  siteEmail: "info@amlak.example.com",
  siteAddress: "تهران، خیابان ولیعصر، پلاک ۱۲۳",
  siteWorkingHours: "شنبه تا پنج‌شنبه ۸ الی ۲۰",
  themePrimaryColor: DEFAULT_THEME_PRIMARY,
  socialTelegram: "",
  socialInstagram: "",
  socialTwitter: "",
  socialLinkedin: "",
  bookingDefaultCommission: 10,
};

const KEYS = [
  "site_name", "site_tagline", "site_description", "site_logo_url",
  "site_phone", "site_email", "site_address", "site_working_hours",
  "theme_primary_color",
  "social_telegram", "social_instagram", "social_twitter", "social_linkedin",
  "booking_default_commission",
];

let cache: { data: SiteSettings; ts: number } | null = null;
const TTL = 30_000;

export async function getSiteSettings(): Promise<SiteSettings> {
  if (cache && Date.now() - cache.ts < TTL) return cache.data;
  try {
    const rows = await db.select().from(settings).where(inArray(settings.key, KEYS));
    const map = new Map(rows.map((r) => [r.key, r.value as unknown]));
    const s: SiteSettings = { ...DEFAULTS };
    if (map.has("site_name")) s.siteName = String(map.get("site_name"));
    if (map.has("site_tagline")) s.siteTagline = String(map.get("site_tagline"));
    if (map.has("site_description")) s.siteDescription = String(map.get("site_description"));
    if (map.has("site_logo_url")) s.siteLogoUrl = String(map.get("site_logo_url"));
    if (map.has("site_phone")) s.sitePhone = String(map.get("site_phone"));
    if (map.has("site_email")) s.siteEmail = String(map.get("site_email"));
    if (map.has("site_address")) s.siteAddress = String(map.get("site_address"));
    if (map.has("site_working_hours")) s.siteWorkingHours = String(map.get("site_working_hours"));
    const themeColor = normalizeThemeColor(map.get("theme_primary_color"));
    if (themeColor && themeColor !== LEGACY_DEFAULT_THEME_PRIMARY) s.themePrimaryColor = themeColor;
    if (map.has("social_telegram")) s.socialTelegram = String(map.get("social_telegram"));
    if (map.has("social_instagram")) s.socialInstagram = String(map.get("social_instagram"));
    if (map.has("social_twitter")) s.socialTwitter = String(map.get("social_twitter"));
    if (map.has("social_linkedin")) s.socialLinkedin = String(map.get("social_linkedin"));
    if (map.has("booking_default_commission")) s.bookingDefaultCommission = Number(map.get("booking_default_commission")) || 10;
    cache = { data: s, ts: Date.now() };
    return s;
  } catch {
    return DEFAULTS;
  }
}

export function invalidateSettingsCache() { cache = null; }
