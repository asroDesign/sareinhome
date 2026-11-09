"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { JalaliDatePicker } from "@/components/JalaliDatePicker";
import { PROTECTED_ACCOUNTS } from "@/lib/finance-validation";
import { toFa } from "@/lib/format";
import Link from "next/link";
import { CurrencyInput } from "@/components/CurrencyInput";
export type Account = { id:number; code:string; name:string; type:string; level:string; parentCode:string|null; isActive:boolean; isSystem:boolean };
const types: Record<string,string> = { asset:"دارایی",liability:"بدهی",equity:"سرمایه",revenue:"درآمد",expense:"هزینه" };
const levels: Record<string,string> = { general:"کل",subsidiary:"معین",detail:"تفصیلی" };
const input = "w-full rounded-xl border border-slate-300 bg-white p-3 text-sm";
const button = "rounded-xl bg-emerald-800 px-5 py-3 text-sm font-bold text-white disabled:opacity-40";
function today() { return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Tehran",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date()); }
export default function AccountingManager({ accounts, mode, closedThrough = "" }: { accounts:Account[]; mode:"entry"|"accounts"|"period"; closedThrough?:string }) {
 const router = useRouter();
 const [busy,setBusy]=useState(false), [error,setError]=useState(""), [saved,setSaved]=useState<number|null>(null);
 const [description,setDescription]=useState(""), [documentDate,setDate]=useState(today), [documentType,setType]=useState("general"), [reference,setReference]=useState("");
 const [token,setToken]=useState("");
 const [lines,setLines]=useState([{code:"",debit:0,credit:0,description:""},{code:"",debit:0,credit:0,description:""}]);
 const blank = { id:0, code:"",name:"",type:"asset",level:"general",parentCode:"",isActive:true,isSystem:false };
 const [account,setAccount]=useState(blank);
 const [lockDate,setLockDate]=useState(closedThrough), [reason,setReason]=useState("");
 const available=accounts.filter(a=>a.isActive && !PROTECTED_ACCOUNTS.includes(a.code) && !accounts.some(c=>c.parentCode===a.code));
 const debit=lines.reduce((n,l)=>n+l.debit,0),credit=lines.reduce((n,l)=>n+l.credit,0);
 async function send(path:string,body:unknown,method="POST") {
   setBusy(true);setError("");setSaved(null);
   try { const res=await fetch(`/api/admin/accounting/${path}`,{method,headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});const data=await res.json();if(!res.ok) throw new Error(data.error || "ثبت انجام نشد");router.refresh();return data; }
   catch(e){setError(e instanceof Error?e.message:"خطای ارتباط");return null;}finally{setBusy(false);}
 }
 async function post(){const key=token||crypto.randomUUID();setToken(key);const result=await send("entries",{description,documentDate,documentType,attachmentReference:reference,idempotencyKey:key,lines});if(result){setSaved(result.entry.id);setDescription("");setReference("");setLines([{code:"",debit:0,credit:0,description:""},{code:"",debit:0,credit:0,description:""}]);setToken("");}}
 return <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
  {error && <p role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-800">{error}</p>}
  {saved!==null && <p role="status" className="rounded-xl bg-emerald-50 p-4 text-emerald-900">ذخیره شد. {saved>0 && <Link className="font-bold underline" href={`/admin/accounting/entries/${saved}`}>مشاهده و چاپ روکش سند</Link>}</p>}
  {mode==="entry" && <><h2 className="text-lg font-bold">ثبت سند دستی</h2><p className="text-sm leading-7 text-slate-500">مبالغ را به تومان وارد کنید. سند قطعی قابل حذف یا بازنویسی نیست؛ برای اصلاح آن سند برگشت صادر کنید. ماندهٔ رزرو و کیف پول از عملیات اختصاصی آن‌ها کنترل می‌شود.</p>
   <div className="grid gap-4 sm:grid-cols-3"><label className="space-y-2 text-sm">نوع سند<select className={input} value={documentType} onChange={e=>setType(e.target.value)}>{Object.entries({general:"عمومی",income:"درآمد",expense:"هزینه",opening:"افتتاحیه",adjustment:"اصلاحی"}).map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label><div className="space-y-2 text-sm">تاریخ سند<JalaliDatePicker value={documentDate} onChange={setDate} /></div><label className="space-y-2 text-sm">شماره مرجع / پیوست<input className={input} maxLength={240} value={reference} onChange={e=>setReference(e.target.value)} /></label></div>
   <label className="block text-sm">شرح سند<textarea className={`${input} mt-2`} value={description} maxLength={2000} onChange={e=>setDescription(e.target.value)} /></label>
   <div className="space-y-3">{lines.map((line,i)=><div key={i} className="grid items-end gap-3 rounded-xl bg-slate-50 p-4 md:grid-cols-[2fr_1fr_1fr_2fr_auto]">
    <label className="text-xs">حساب<select aria-label={`حساب ردیف ${i+1}`} className={`${input} mt-2`} value={line.code} onChange={e=>setLines(rows=>rows.map((r,j)=>j===i?{...r,code:e.target.value}:r))}><option value="">انتخاب حساب</option>{available.map(a=><option key={a.id} value={a.code}>{a.code} · {a.name}</option>)}</select></label>
    {(["debit","credit"] as const).map(key=><label key={key} className="text-xs">{key==="debit"?"بدهکار":"بستانکار"}<CurrencyInput value={line[key]} onValueChange={value=>setLines(rows=>rows.map((r,j)=>j===i?{...r,[key]:value}:r))} className={`${input} mt-2`} /></label>)}
    <label className="text-xs">شرح ردیف<input className={`${input} mt-2`} maxLength={500} value={line.description} onChange={e=>setLines(rows=>rows.map((r,j)=>j===i?{...r,description:e.target.value}:r))} /></label><button type="button" disabled={lines.length<=2} onClick={()=>setLines(rows=>rows.filter((_,j)=>j!==i))} className="p-3 text-sm text-rose-700 disabled:opacity-30">حذف</button>
   </div>)}</div>
   <button type="button" disabled={lines.length>=100} onClick={()=>setLines([...lines,{code:"",debit:0,credit:0,description:""}])} className="rounded-xl border border-slate-300 px-4 py-2 text-sm">افزودن ردیف</button>
   <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-slate-900 p-5 text-white"><div className="space-y-2 text-sm"><p>بدهکار: {toFa(debit.toLocaleString("en-US"))} تومان · بستانکار: {toFa(credit.toLocaleString("en-US"))} تومان</p><p aria-live="polite">اختلاف: {toFa(Math.abs(debit-credit).toLocaleString("en-US"))} تومان</p></div><button disabled={busy || !description.trim() || !documentDate || debit<=0 || debit!==credit || lines.some(l=>!l.code)} className={button} onClick={post}>{busy?"در حال ثبت…":"ثبت قطعی سند"}</button></div>
  </>}
  {mode==="accounts" && <><h2 className="text-lg font-bold">کدینگ حساب‌ها: کل / معین / تفصیلی</h2><p className="text-sm text-slate-500">کد و ساختار حساب‌های سیستمی یا دارای گردش حفظ می‌شود. عنوان حساب قابل ویرایش است.</p>
   <div className="grid gap-3 sm:grid-cols-3"><label className="text-xs">کد<input className={`${input} mt-2`} value={account.code} onChange={e=>setAccount({...account,code:e.target.value})} /></label><label className="text-xs">عنوان<input className={`${input} mt-2`} value={account.name} onChange={e=>setAccount({...account,name:e.target.value})} /></label><label className="text-xs">گروه<select className={`${input} mt-2`} value={account.type} onChange={e=>setAccount({...account,type:e.target.value,parentCode:""})}>{Object.entries(types).map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label><label className="text-xs">سطح<select className={`${input} mt-2`} value={account.level} onChange={e=>setAccount({...account,level:e.target.value,parentCode:""})}>{Object.entries(levels).map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label><label className="text-xs">حساب والد<select className={`${input} mt-2`} value={account.parentCode} onChange={e=>setAccount({...account,parentCode:e.target.value})}><option value="">بدون والد</option>{accounts.filter(a=>a.id!==account.id && a.type===account.type && a.level===(account.level==="detail"?"subsidiary":"general")).map(a=><option key={a.id} value={a.code}>{a.code} · {a.name}</option>)}</select></label><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={account.isActive} onChange={e=>setAccount({...account,isActive:e.target.checked})} />حساب فعال</label></div>
   <div className="flex gap-3"><button disabled={busy} className={button} onClick={async()=>{if(await send("accounts",account,account.id?"PATCH":"POST")){setAccount(blank);setSaved(0);}}}>{busy?"در حال ذخیره…":account.id?"ذخیره ویرایش":"تعریف حساب"}</button>{!!account.id && <button className="text-sm" onClick={()=>setAccount(blank)}>انصراف از ویرایش</button>}</div>
   <div className="overflow-x-auto"><table className="table table-zebra table-sm w-full text-right text-sm"><thead><tr>{["کد","حساب","گروه","سطح","والد","وضعیت","عملیات"].map(t=><th key={t} className="p-3">{t}</th>)}</tr></thead><tbody>{accounts.map(a=><tr key={a.id} className="border-t border-slate-100"><td className="p-3">{a.code}</td><td className="p-3">{a.name}{a.isSystem?" · سیستمی":""}</td><td>{types[a.type]}</td><td>{levels[a.level]}</td><td>{a.parentCode||"—"}</td><td>{a.isActive?"فعال":"غیرفعال"}</td><td><button className="p-3 text-emerald-800" onClick={()=>{setAccount({...a,parentCode:a.parentCode||""});setSaved(null);}}>ویرایش</button></td></tr>)}</tbody></table></div>
  </>}
  {mode==="period" && <><h2 className="text-lg font-bold">بستن دورهٔ ثبت اسناد دستی</h2><p className="text-sm leading-7 text-slate-600">ثبت سند دستی و برگشت با تاریخ قبل یا برابر این تاریخ مسدود می‌شود. اسناد خودکار رزرو متوقف نمی‌شوند. پاک کردن تاریخ، دوره را باز می‌کند. تغییر همراه با نام مدیر در سوابق ثبت می‌شود.</p><JalaliDatePicker value={lockDate} onChange={setLockDate} /><button className="text-sm text-rose-700" onClick={()=>setLockDate("")}>پاک کردن تاریخ و بازکردن دوره</button><label className="block text-sm">دلیل تغییر<textarea className={`${input} mt-2`} value={reason} maxLength={1000} onChange={e=>setReason(e.target.value)} /></label><button className={button} disabled={busy||!reason.trim()} onClick={async()=>{if(await send("period",{date:lockDate,reason})){setSaved(0);setReason("");}}}>{busy?"در حال ثبت…":"ذخیره وضعیت دوره"}</button></>}
 </section>;
}
