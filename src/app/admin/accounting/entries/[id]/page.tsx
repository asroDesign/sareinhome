import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { financeAccounts, financeEntries, financeLines, users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";
import { formatJalali } from "@/lib/jalali";
import EntryActions from "./EntryActions";
export const dynamic="force-dynamic";
export const metadata={title:"روکش سند حسابداری",robots:{index:false,follow:false}};
export default async function Page({params}:{params:Promise<{id:string}>}) {
 const user=await getSessionUser();if(user?.role!=="admin")notFound();
 const id=Number((await params).id);if(!Number.isSafeInteger(id))notFound();
 const [row]=await db.select({entry:financeEntries,author:users.name}).from(financeEntries).leftJoin(users,eq(users.id,financeEntries.createdBy)).where(eq(financeEntries.id,id)).limit(1);if(!row)notFound();
 const [lines,site,reversed]=await Promise.all([db.select({line:financeLines,account:financeAccounts,party:users.name}).from(financeLines).innerJoin(financeAccounts,eq(financeAccounts.id,financeLines.accountId)).leftJoin(users,eq(users.id,financeLines.counterpartyUserId)).where(eq(financeLines.entryId,id)).orderBy(financeLines.id),getSiteSettings(),db.select({id:financeEntries.id}).from(financeEntries).where(and(eq(financeEntries.refType,"manual_reversal"),eq(financeEntries.refId,id))).limit(1)]);
 const n=(value:number)=>value.toLocaleString("fa-IR");
 return <div className="space-y-5"><Link className="print:hidden text-sm text-primary" href="/admin/accounting?tab=journal">بازگشت به دفتر روزنامه</Link><EntryActions id={id} canReverse={row.entry.refType==="manual"&&!reversed.length}/><article className="accounting-voucher rounded-box border bg-base-100 p-5 sm:p-10" dir="rtl">
 <header className="flex flex-wrap justify-between gap-4 border-b-2 border-base-300 pb-5"><div><p className="text-sm">{site.siteName}</p><h1 className="mt-3 text-2xl font-medium">روکش سند حسابداری</h1></div><div className="space-y-2 text-sm"><p>شماره سند: {n(row.entry.number)}</p><p>تاریخ سند: {formatJalali(new Date(row.entry.documentDate+"T12:00:00Z"))}</p><p>واحد: تومان</p></div></header>
 <p className="my-6 leading-8">شرح: {row.entry.description}</p>{row.entry.attachmentReference&&<p className="mb-4 text-sm">مرجع پیوست: {row.entry.attachmentReference}</p>}{reversed[0]&&<p className="mb-4">این سند با <Link href={`/admin/accounting/entries/${reversed[0].id}`} className="underline">سند برگشت</Link> اصلاح شده است.</p>}
 <div className="overflow-x-auto"><table className="table table-zebra table-sm w-full border-collapse text-right text-xs sm:text-sm"><thead><tr>{["ردیف","کد و عنوان حساب","شرح / طرف حساب","بدهکار","بستانکار"].map(t=><th className="border border-base-300 bg-base-200 p-3" key={t}>{t}</th>)}</tr></thead><tbody>{lines.map(({line,account,party},i)=><tr key={line.id}><td className="border p-3">{n(i+1)}</td><td className="border p-3">{account.code} · {account.name}</td><td className="border p-3">{line.description}{party&&` · ${party}`}</td><td className="border p-3">{n(line.debit)}</td><td className="border p-3">{n(line.credit)}</td></tr>)}</tbody><tfoot><tr className="font-medium"><td className="border p-3" colSpan={3}>جمع</td><td className="border p-3">{n(lines.reduce((s,r)=>s+r.line.debit,0))}</td><td className="border p-3">{n(lines.reduce((s,r)=>s+r.line.credit,0))}</td></tr></tfoot></table></div>
 <div className="mt-10 grid grid-cols-3 gap-5 text-center text-sm"><div>تنظیم‌کننده<p className="mt-3">{row.author||"سیستم"}</p></div><div>کنترل حسابداری<div className="h-20"/></div><div>تأیید مدیریت<div className="h-20"/></div></div><p className="mt-6 border-t pt-3 text-xs text-base-content/60">زمان ثبت: {formatJalali(row.entry.createdAt)} · مرجع سیستمی: {row.entry.refType||"—"} / {row.entry.refId||"—"}</p>
 </article></div>;
}
