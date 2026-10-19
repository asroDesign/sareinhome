import { NextResponse } from "next/server";
import { db } from "@/db";
import { financeAudit, settings } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { validISODate } from "@/lib/finance-validation";
import { eq, sql } from "drizzle-orm";
export async function POST(req: Request) {
 const user = await getSessionUser();
 if (user?.role !== "admin") return NextResponse.json({ error:"دسترسی مجاز نیست" },{status:403});
 const data = await req.json().catch(()=>null);
 if (!data || (data.date !== "" && !validISODate(data.date)) || typeof data.reason !== "string" || !data.reason.trim() || data.reason.length > 1000) return NextResponse.json({error:"تاریخ و دلیل تغییر را وارد کنید"},{status:400});
 await db.transaction(async tx => {
   await tx.execute(sql`select pg_advisory_xact_lock(77112001)`);
   const [old] = await tx.select().from(settings).where(eq(settings.key,"finance_manual_closed_through"));
   await tx.insert(settings).values({key:"finance_manual_closed_through",value:data.date}).onConflictDoUpdate({target:settings.key,set:{value:data.date}});
   await tx.insert(financeAudit).values({actorId:user.id,action:"manual_period_changed",detail:{before:old?.value || "",after:data.date,reason:data.reason}});
 });
 return NextResponse.json({ok:true});
}
