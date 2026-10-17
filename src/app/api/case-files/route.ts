import { NextResponse } from "next/server";
import { db } from "@/db";
import { agencies, caseFileItems, caseFiles } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { randomBytes } from "crypto";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

async function getMyAgency(userId: number) {
  const [a] = await db.select().from(agencies).where(eq(agencies.ownerId, userId)).limit(1);
  return a ?? null;
}

// GET — list of the current agency's case files
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "لطفاً وارد شوید" }, { status: 401 });
  if (user.role !== "agency" && user.role !== "admin") {
    return NextResponse.json({ ok: false, error: "این قابلیت فقط برای مشاورهای املاک است" }, { status: 403 });
  }
  const agency = user.role === "admin" ? (await db.select().from(agencies).limit(1))[0] : await getMyAgency(user.id);
  if (!agency) return NextResponse.json({ ok: false, error: "آژانس یافت نشد" }, { status: 404 });

  const rows = await db
    .select({
      id: caseFiles.id, title: caseFiles.title, clientName: caseFiles.clientName,
      clientPhone: caseFiles.clientPhone, status: caseFiles.status, shareToken: caseFiles.shareToken,
      viewsCount: caseFiles.viewsCount, createdAt: caseFiles.createdAt,
      itemsCount: sql<number>`(select count(*)::int from case_file_items where case_file_id = ${caseFiles.id})`,
    })
    .from(caseFiles)
    .where(eq(caseFiles.agencyId, agency.id))
    .orderBy(desc(caseFiles.createdAt));

  return NextResponse.json({ ok: true, caseFiles: rows, agencyId: agency.id });
}

// POST { title, clientName, clientPhone, description, dealType, budgetMin, budgetMax, ... propertyIds[] }
export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "لطفاً وارد شوید" }, { status: 401 });
  if (user.role !== "agency" && user.role !== "admin") {
    return NextResponse.json({ ok: false, error: "این قابلیت فقط برای مشاورهای املاک است" }, { status: 403 });
  }

  const data = (await req.json().catch(() => null)) as {
    title?: string; clientName?: string; clientPhone?: string; description?: string;
    dealType?: string; budgetMin?: number; budgetMax?: number;
    areaMin?: number; areaMax?: number; rooms?: number; notes?: string;
    propertyIds?: number[];
    theme?: string;
  } | null;
  if (!data?.title) return NextResponse.json({ ok: false, error: "عنوان الزامی است" }, { status: 400 });

  const agency = user.role === "admin" ? (await db.select().from(agencies).limit(1))[0] : await getMyAgency(user.id);
  if (!agency) return NextResponse.json({ ok: false, error: "ابتدا یک آژانس ثبت کنید" }, { status: 404 });

  const shareToken = randomBytes(16).toString("hex");
  const [row] = await db.insert(caseFiles).values({
    agencyId: agency.id,
    ownerUserId: user.id,
    title: data.title,
    clientName: data.clientName ?? null,
    clientPhone: data.clientPhone ?? null,
    description: data.description ?? null,
    dealType: data.dealType ?? null,
    budgetMin: data.budgetMin ?? null,
    budgetMax: data.budgetMax ?? null,
    areaMin: data.areaMin ?? null,
    areaMax: data.areaMax ?? null,
    rooms: data.rooms ?? null,
    notes: data.notes ?? null,
    shareToken,
    theme: data.theme ?? "emerald",
  }).returning();

  if (data.propertyIds && data.propertyIds.length > 0) {
    const items = data.propertyIds.map((pid, idx) => ({
      caseFileId: row.id, propertyId: pid, sortOrder: idx,
    }));
    await db.insert(caseFileItems).values(items).onConflictDoNothing();
  }

  return NextResponse.json({ ok: true, caseFile: row });
}
