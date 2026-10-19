import { NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { financeAccounts, financeLines, financeAudit } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
async function save(req: Request, editing: boolean) {
 const user = await getSessionUser();
 if (user?.role !== "admin") return NextResponse.json({ error: "دسترسی مجاز نیست" }, { status: 403 });
 try {
   const data = await req.json();
   if (!data || typeof data.name !== "string" || !data.name.trim() || data.name.length > 160 || typeof data.code !== "string" || !/^\d{1,20}$/.test(data.code) || !["asset","liability","equity","revenue","expense"].includes(data.type) || !["general","subsidiary","detail"].includes(data.level) || typeof data.isActive !== "boolean") throw new Error("کد، عنوان، نوع و سطح حساب را درست وارد کنید");
   const saved = await db.transaction(async tx => {
     await tx.execute(sql`select pg_advisory_xact_lock(77112001)`);
     const accounts = await tx.select().from(financeAccounts);
     const old = editing ? accounts.find(a => a.id === Number(data.id)) : undefined;
     if (editing && !old) throw new Error("حساب پیدا نشد");
     const parentCode = data.parentCode || null;
     if (parentCode) {
       const parent = accounts.find(a => a.code === parentCode);
       if (!parent?.isActive || parent.type !== data.type || (data.level === "subsidiary" ? parent.level !== "general" : data.level === "detail" ? parent.level !== "subsidiary" : true) || parent.code === data.code) throw new Error("حساب والد باید فعال، هم‌نوع و یک سطح بالاتر باشد");
       const [usedParent] = await tx.select({ id: financeLines.id }).from(financeLines).where(eq(financeLines.accountId, parent.id)).limit(1);
       if (usedParent && old?.parentCode !== parentCode) throw new Error("حساب دارای گردش نمی‌تواند والد جدید شود");
     } else if (data.level !== "general") throw new Error("برای حساب معین و تفصیلی، والد انتخاب کنید");
     if (old) {
       const structureChanged = data.code !== old.code || data.type !== old.type || data.level !== old.level || parentCode !== old.parentCode;
       const [used] = await tx.select({ id: financeLines.id }).from(financeLines).where(eq(financeLines.accountId, old.id)).limit(1);
       const children = accounts.some(a => a.parentCode === old.code);
       if (old.isSystem && (structureChanged || !data.isActive)) throw new Error("ساختار و فعال بودن حساب سیستمی قابل تغییر نیست");
       if ((used || children) && structureChanged) throw new Error("ساختار حساب دارای گردش یا زیرحساب قابل تغییر نیست؛ حساب جدید بسازید");
       if (children && !data.isActive) throw new Error("ابتدا زیرحساب‌ها را بررسی کنید؛ والد قابل غیرفعال کردن نیست");
     }
     const values = { name: data.name.trim(), code: data.code, type: data.type, level: data.level, parentCode, isActive: data.isActive };
     const [row] = old ? await tx.update(financeAccounts).set(values).where(eq(financeAccounts.id, old.id)).returning() : await tx.insert(financeAccounts).values({ ...values, isSystem: false }).returning();
     await tx.insert(financeAudit).values({ actorId: user.id, action: old ? "account_updated" : "account_created", entityId: row.id, detail: { before: old || null, after: row } });
     return row;
   });
   return NextResponse.json({ ok: true, account: saved });
 } catch (error) { return NextResponse.json({ error: error instanceof Error && !("code" in error) ? error.message : "کد حساب تکراری یا اطلاعات نامعتبر است" }, { status: 400 }); }
}
export async function POST(req: Request) { return save(req, false); }
export async function PATCH(req: Request) { return save(req, true); }
