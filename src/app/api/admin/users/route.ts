import { NextResponse } from "next/server";
import { ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** GET /api/admin/users?q=… — search users for admin ticket creation. */
export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست." }, { status: 403 });
  }
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim();
  if (q.length < 2) return NextResponse.json({ ok: true, users: [] });
  const pattern = `%${q}%`;
  const rows = await db.select({ id: users.id, name: users.name, phone: users.phone, role: users.role })
    .from(users)
    .where(or(ilike(users.name, pattern), ilike(users.phone, pattern)))
    .limit(20);
  return NextResponse.json({ ok: true, users: rows });
}
