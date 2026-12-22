import { NextResponse } from "next/server";
import { inArray } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** GET /api/admin/staff — users eligible for ticket assignment. */
export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ ok: false, error: "دسترسی مجاز نیست." }, { status: 403 });
  }
  const staff = await db.select({ id: users.id, name: users.name, phone: users.phone, role: users.role })
    .from(users)
    .where(inArray(users.role, ["admin", "host", "agency"]))
    .orderBy(users.name)
    .limit(200);
  return NextResponse.json({ ok: true, staff });
}
