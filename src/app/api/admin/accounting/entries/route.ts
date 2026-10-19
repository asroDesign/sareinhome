import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { financeAccounts, financeEntries, financeLines, financeAudit, settings } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { validateManualEntry } from "@/lib/finance-validation";
export async function POST(req: Request) {
 const user = await getSessionUser();
 if (user?.role !== "admin") return NextResponse.json({ error: "دسترسی مجاز نیست" }, { status: 403 });
 try {
   const data = validateManualEntry(await req.json());
   const result = await db.transaction(async tx => {
     await tx.execute(sql`select pg_advisory_xact_lock(77112001)`);
     const [duplicate] = await tx.select().from(financeEntries).where(eq(financeEntries.idempotencyKey, data.idempotencyKey)).limit(1);
     if (duplicate) return duplicate;
     const [lock] = await tx.select().from(settings).where(eq(settings.key, "finance_manual_closed_through")).limit(1);
     if (typeof lock?.value === "string" && data.documentDate <= lock.value) throw new Error("دوره این سند بسته شده است");
     const accounts = await tx.select().from(financeAccounts);
     for (const line of data.lines) {
       const account = accounts.find(a => a.code === line.code);
       if (!account?.isActive || accounts.some(a => a.parentCode === line.code)) throw new Error("فقط حساب فعال بدون زیرحساب قابل ثبت است");
     }
     if (data.documentType === "expense" && !data.lines.some(l => l.debit > 0 && accounts.find(a => a.code === l.code)?.type === "expense")) throw new Error("سند هزینه باید حساب هزینه بدهکار داشته باشد");
     if (data.documentType === "income" && !data.lines.some(l => l.credit > 0 && accounts.find(a => a.code === l.code)?.type === "revenue")) throw new Error("سند درآمد باید حساب درآمد بستانکار داشته باشد");
     const [number] = await tx.select({ next: sql<number>`coalesce(max(${financeEntries.number}), 1000)+1` }).from(financeEntries);
     const { lines, ...entry } = data;
     const [saved] = await tx.insert(financeEntries).values({ ...entry, number: Number(number.next), refType: "manual", createdBy: user.id }).returning();
     await tx.insert(financeLines).values(lines.map(l => ({ accountId: accounts.find(a => a.code === l.code)!.id, entryId: saved.id, debit: l.debit, credit: l.credit, description: l.description })));
     await tx.insert(financeAudit).values({ actorId: user.id, action: "manual_posted", entityId: saved.id, detail: { number: saved.number } });
     return saved;
   });
   return NextResponse.json({ ok: true, entry: result });
 } catch (error) { return NextResponse.json({ error: error instanceof Error && !("code" in error) ? error.message : "ثبت سند انجام نشد؛ اطلاعات را بررسی کنید" }, { status: 400 }); }
}
