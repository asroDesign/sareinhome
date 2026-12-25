import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { crmContactCaseFiles, crmContactProperties } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { myCaseFileIds, myPropertyIds } from "@/lib/crm";
import { ownContact } from "@/lib/crm-access";

export const dynamic = "force-dynamic";

// POST { propertyId? | caseFileId? } — attach one of the agent's listings or case files
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "وارد شوید." }, { status: 401 });
  const contactId = Number((await params).id);
  if (!(await ownContact(contactId, user.id))) return NextResponse.json({ ok: false, error: "مشتری پیدا نشد." }, { status: 404 });
  const data = (await req.json().catch(() => null)) as { propertyId?: number; caseFileId?: number } | null;

  if (data?.propertyId) {
    const [id] = await myPropertyIds(user.id, [Number(data.propertyId)]);
    if (!id) return NextResponse.json({ ok: false, error: "این آگهی متعلق به شما نیست." }, { status: 403 });
    await db.insert(crmContactProperties).values({ contactId, propertyId: id }).onConflictDoNothing();
    return NextResponse.json({ ok: true });
  }
  if (data?.caseFileId) {
    const [id] = await myCaseFileIds(user.id, [Number(data.caseFileId)]);
    if (!id) return NextResponse.json({ ok: false, error: "این فایل متعلق به شما نیست." }, { status: 403 });
    await db.insert(crmContactCaseFiles).values({ contactId, caseFileId: id }).onConflictDoNothing();
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ ok: false, error: "آگهی یا فایل را انتخاب کنید." }, { status: 400 });
}

// DELETE { propertyId? | caseFileId? } — detach
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: "وارد شوید." }, { status: 401 });
  const contactId = Number((await params).id);
  if (!(await ownContact(contactId, user.id))) return NextResponse.json({ ok: false, error: "مشتری پیدا نشد." }, { status: 404 });
  const data = (await req.json().catch(() => null)) as { propertyId?: number; caseFileId?: number } | null;
  if (data?.propertyId) await db.delete(crmContactProperties).where(and(eq(crmContactProperties.contactId, contactId), eq(crmContactProperties.propertyId, Number(data.propertyId))));
  else if (data?.caseFileId) await db.delete(crmContactCaseFiles).where(and(eq(crmContactCaseFiles.contactId, contactId), eq(crmContactCaseFiles.caseFileId, Number(data.caseFileId))));
  else return NextResponse.json({ ok: false, error: "موردی برای حذف مشخص نشده است." }, { status: 400 });
  return NextResponse.json({ ok: true });
}
