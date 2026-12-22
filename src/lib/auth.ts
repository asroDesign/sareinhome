import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { and, eq, gt } from "drizzle-orm";
import { randomBytes, randomInt } from "crypto";

export const SESSION_COOKIE = "amlak_sid";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days

export function generateOtp(): string {
  // 6-digit numeric code
  return String(randomInt(100000, 1000000));
}

export function normalizePhone(input: string): string {
  const digits = input
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/\D/g, "");
  if (digits.startsWith("98")) return "0" + digits.slice(2);
  if (digits.startsWith("9") && digits.length === 10) return "0" + digits;
  return digits;
}

export function isValidIranianMobile(phone: string): boolean {
  return /^09\d{9}$/.test(normalizePhone(phone));
}

export type SessionUser = {
  id: number;
  name: string;
  phone: string;
  role: string;
  avatarUrl: string | null;
  walletBalance: number;
  isVerified: boolean;
};

/**
 * Create a session row in DB and attach the session cookie.
 * If a `response` is provided, the cookie is set on the response object
 * (recommended in route handlers — most reliable across all Next.js versions).
 * If omitted, falls back to `cookies().set()` (only works in server actions
 * or route handlers that don't return `NextResponse.json(...)`).
 */
export async function createSession(userId: number, role: string, response?: NextResponse): Promise<string> {
  const id = randomBytes(24).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await db.insert(sessions).values({ id, userId, role, expiresAt });
  const opts = {
    httpOnly: true,
    // Secure by default in production (HTTPS); plain-http cookies only in
    // local dev, unless SESSION_SECURE forces it.
    secure: process.env.NODE_ENV === "production" || process.env.SESSION_SECURE === "true",
    sameSite: "lax" as const,
    expires: expiresAt,
    path: "/",
  };
  if (response) {
    response.cookies.set(SESSION_COOKIE, id, opts);
  } else {
    (await cookies()).set(SESSION_COOKIE, id, opts);
  }
  return id;
}

export async function destroySession(response?: NextResponse): Promise<void> {
  const store = await cookies();
  const sid = store.get(SESSION_COOKIE)?.value;
  if (sid) {
    await db.delete(sessions).where(eq(sessions.id, sid));
  }
  if (response) {
    response.cookies.set(SESSION_COOKIE, "", { maxAge: 0, path: "/" });
  } else {
    store.delete(SESSION_COOKIE);
  }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const sid = store.get(SESSION_COOKIE)?.value;
  if (!sid) return null;
  const rows = await db
    .select({ session: sessions, user: users })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.id, sid), gt(sessions.expiresAt, new Date())))
    .limit(1);
  if (!rows[0]) return null;
  const u = rows[0].user;
  return {
    id: u.id,
    name: u.name,
    phone: u.phone,
    role: u.role,
    avatarUrl: u.avatarUrl,
    walletBalance: u.walletBalance,
    isVerified: u.isVerified,
  };
}

export async function requireRole(roles: string[]): Promise<SessionUser | null> {
  const user = await getSessionUser();
  if (!user) return null;
  return roles.includes(user.role) ? user : null;
}

/** Admin-only guard for API route handlers: returns the admin or null. */
export async function requireAdmin(): Promise<SessionUser | null> {
  return requireRole(["admin"]);
}
