export const MANUAL_TYPES = ["income", "expense", "general", "opening", "adjustment"] as const;
export const PROTECTED_ACCOUNTS = ["2101", "2102", "2103", "2104", "4101"];
export type ManualLine = { code: string; debit: number; credit: number; description: string };
export function validISODate(value: unknown): value is string {
 if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
 const date = new Date(`${value}T12:00:00Z`);
 return !isNaN(date.getTime()) && date.toISOString().slice(0,10) === value;
}
export function validateManualEntry(value: unknown) {
 if (!value || typeof value !== "object") throw new Error("اطلاعات سند نامعتبر است");
 const d = value as Record<string, unknown>;
 if (typeof d.description !== "string" || !d.description.trim() || d.description.length > 2000) throw new Error("شرح سند الزامی است (حداکثر ۲۰۰۰ حرف)");
 if (!validISODate(d.documentDate)) throw new Error("تاریخ سند نامعتبر است");
 if (!MANUAL_TYPES.includes(d.documentType as typeof MANUAL_TYPES[number])) throw new Error("نوع سند نامعتبر است");
 if (typeof d.idempotencyKey !== "string" || !/^[a-zA-Z0-9-]{16,64}$/.test(d.idempotencyKey)) throw new Error("شناسه درخواست نامعتبر است");
 if (d.attachmentReference != null && (typeof d.attachmentReference !== "string" || d.attachmentReference.length > 240)) throw new Error("شماره مرجع نامعتبر است");
 if (!Array.isArray(d.lines) || d.lines.length < 2 || d.lines.length > 100) throw new Error("سند باید بین ۲ تا ۱۰۰ ردیف داشته باشد");
 const lines: ManualLine[] = d.lines.map(line => {
   if (!line || typeof line !== "object") throw new Error("ردیف نامعتبر است");
   if (typeof line.code !== "string" || !/^\d{1,20}$/.test(line.code)) throw new Error("کد حساب نامعتبر است");
   if (PROTECTED_ACCOUNTS.includes(line.code)) throw new Error("حساب‌های رزرو و کیف پول فقط از عملیات مربوطه قابل تغییر هستند");
   if (![line.debit,line.credit].every(n => typeof n === "number" && Number.isSafeInteger(n) && n >= 0) || (line.debit > 0) === (line.credit > 0)) throw new Error("هر ردیف باید فقط بدهکار یا بستانکار و مبلغ صحیح مثبت باشد");
   if (line.description != null && (typeof line.description !== "string" || line.description.length > 500)) throw new Error("شرح ردیف نامعتبر است");
   return { code: line.code, debit: line.debit, credit: line.credit, description: line.description || "" };
 });
 const debit = lines.reduce((n,l) => n+l.debit,0), credit = lines.reduce((n,l) => n+l.credit,0);
 if (!Number.isSafeInteger(debit) || !Number.isSafeInteger(credit) || debit !== credit) throw new Error("جمع بدهکار و بستانکار باید برابر و در محدوده مجاز باشد");
 return { description: d.description.trim(), documentDate: d.documentDate, documentType: d.documentType as string, idempotencyKey: d.idempotencyKey, attachmentReference: (d.attachmentReference as string) || null, lines };
}
