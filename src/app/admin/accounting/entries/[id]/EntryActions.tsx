"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { JalaliDatePicker } from "@/components/JalaliDatePicker";
import { TextInput } from "@/components/forms";
export default function EntryActions({ id, canReverse }: { id:number; canReverse:boolean }) {
 const [reason,setReason]=useState(""),[date,setDate]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 const router=useRouter();
 return <div className="print:hidden space-y-3 rounded-xl border bg-white p-4"><button onClick={()=>window.print()} className="rounded-xl bg-emerald-800 px-6 py-3 font-bold text-white">چاپ روکش سند</button>{canReverse && <details><summary className="cursor-pointer py-3 text-sm text-rose-700">صدور سند برگشت</summary><p className="mb-3 text-xs">اصل سند حفظ و سندی با بدهکار و بستانکار معکوس ثبت می‌شود.</p><JalaliDatePicker value={date} onChange={setDate} placeholder="تاریخ سند برگشت" /><label className="mt-3 block text-sm">علت برگشت<TextInput value={reason} onChange={e=>setReason(e.target.value)} className="mt-2 w-full" /></label><button disabled={busy||!date||!reason.trim()} className="mt-3 rounded-lg bg-rose-700 px-5 py-3 text-sm text-white disabled:opacity-40" onClick={async()=>{setBusy(true);setError("");try{const r=await fetch(`/api/admin/accounting/entries/${id}/reverse`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({documentDate:date,reason})});const d=await r.json();if(!r.ok)throw new Error(d.error);router.push(`/admin/accounting/entries/${d.entry.id}`);router.refresh();}catch(e){setError(e instanceof Error?e.message:"خطای ارتباط");}finally{setBusy(false);}}}>{busy?"در حال ثبت…":"ثبت سند برگشت"}</button>{error&&<p role="alert" className="mt-3 text-rose-700">{error}</p>}</details>}</div>;
}
