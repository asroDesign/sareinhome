import { db } from "@/db";
import { financeAccounts,financeEntries,financeLines } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { validISODate } from "@/lib/finance-validation";
import { and,eq,gte,lte,asc,sql,type SQL } from "drizzle-orm";
export async function GET(req: Request) {
 if ((await getSessionUser())?.role!=="admin")return new Response(null,{status:403});
 const q=new URL(req.url).searchParams, conditions: SQL[]=[];
 if(validISODate(q.get("from")))conditions.push(gte(financeEntries.documentDate,q.get("from")!));
 if(validISODate(q.get("to")))conditions.push(lte(financeEntries.documentDate,q.get("to")!));
 if(q.get("account"))conditions.push(sql`${financeAccounts.code} in (with recursive subtree as (select code from finance_accounts where code=${q.get("account")} union select a.code from finance_accounts a join subtree p on a.parent_code=p.code) select code from subtree)`);
 const encoder=new TextEncoder();
 const quote=(v:unknown)=>`"${String(v??"").replace(/^[=+@-]/,"'$&").replaceAll('"','""')}"`;
 let offset=0;
 const stream=new ReadableStream({
   start(controller){controller.enqueue(encoder.encode('\ufeffشماره,تاریخ,شرح سند,کد حساب,عنوان حساب,شرح ردیف,بدهکار تومان,بستانکار تومان\r\n'));},
   async pull(controller){try{
     const rows=await db.select({entry:financeEntries,line:financeLines,account:financeAccounts}).from(financeEntries).innerJoin(financeLines,eq(financeLines.entryId,financeEntries.id)).innerJoin(financeAccounts,eq(financeAccounts.id,financeLines.accountId)).where(and(...conditions)).orderBy(asc(financeEntries.id),asc(financeLines.id)).limit(500).offset(offset);
     for(const r of rows)controller.enqueue(encoder.encode([r.entry.number,r.entry.documentDate,r.entry.description,r.account.code,r.account.name,r.line.description,r.line.debit,r.line.credit].map(quote).join(',')+'\r\n'));
     offset+=rows.length;if(rows.length<500)controller.close();
   }catch(error){controller.error(error);}}
 });
 return new Response(stream,{headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":"attachment; filename=journal.csv","Cache-Control":"no-store"}});
}
