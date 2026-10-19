import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { financeEntries, financeLines, financeAudit, settings } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { validISODate } from "@/lib/finance-validation";
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
 const user = await getSessionUser();
 if (user?.role !== "admin") return NextResponse.json({ error: "دسترسی مجاز نیست" }, { status: 403 });
 try {
   const id = Number((await params).id), data = await req.json();
   if (!Number.isSafeInteger(id) || !validISODate(data.documentDate) || typeof data.reason !== "string" || !data.reason.trim() || data.reason.length > 1000) throw new Error("تاریخ و علت اصلاح الزامی است");
   const entry = await db.transaction(async tx => {
     await tx.execute(sql`select pg_advisory_xact_lock(77112001)`);
     const [original] = await tx.select().from(financeEntries).where(eq(financeEntries.id,id)).limit(1);
     if (!original || original.refType !== "manual") throw new Error("فقط اسناد دستی از این قسمت برگشت داده می‌شوند");
     const [existing] = await tx.select().from(financeEntries).where(and(eq(financeEntries.refType,"manual_reversal"),eq(financeEntries.refId,id))).limit(1);
     if (existing) return existing;
     const [lock] = await tx.select().from(settings).where(eq(settings.key,"finance_manual_closed_through")).limit(1);
     if (typeof lock?.value === "string" && data.documentDate <= lock.value) throw new Error("تاریخ سند اصلاحی در دوره بسته است");
     const lines = await tx.select().from(financeLines).where(eq(financeLines.entryId,id));
     const [number] = await tx.select({ next: sql<number>`coalesce(max(${financeEntries.number}),1000)+1` }).from(financeEntries);
     const [saved] = await tx.insert(financeEntries).values({ number: Number(number.next), documentType: "adjustment", documentDate: data.documentDate, description: `برگشت سند ${original.number}: ${data.reason.trim()}`, refType:"manual_reversal",refId:id,createdBy:user.id }).returning();
     await tx.insert(financeLines).values(lines.map(l => ({ entryId:saved.id,accountId:l.accountId,debit:l.credit,credit:l.debit,description:l.description,counterpartyUserId:l.counterpartyUserId })));
     await tx.insert(financeAudit).values({ actorId:user.id, action:"manual_reversed",entityId:id,detail:{ reversalId:saved.id,reason:data.reason } });
     return saved;
   });
   return NextResponse.json({ ok:true,entry });
 } catch (error) { return NextResponse.json({ error: error instanceof Error && !("code" in error) ? error.message : "ثبت سند اصلاحی انجام نشد" },{status:400}); }
}
