import { sanitizeRichHtml } from "@/lib/rich-html";

export function blogInput(value: unknown, partial = false) {
 if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("اطلاعات مقاله نامعتبر است");
 const data = value as Record<string, unknown>;
 const result: Record<string, unknown> = {};
 const lengths: Record<string, number> = { title:240, slug:200, body:200000, excerpt:2000, coverImage:2000, coverAlt:240, ogImage:2000, authorName:120, authorAvatar:2000, canonical:2000, metaTitle:60, metaDescription:160, metaKeywords:1000 };
 for (const [key,max] of Object.entries(lengths)) {
   if (!(key in data)) continue;
   if (data[key] !== null && typeof data[key] !== "string") throw new Error("مقدار متنی نامعتبر است");
   let text = String(data[key] ?? "").trim();
   if (text.length > max) throw new Error(`طول ${key} بیش از حد مجاز است`);
   if (key === "body") text = sanitizeRichHtml(text);
   if (["coverImage","ogImage","authorAvatar","canonical"].includes(key) && text) {
     const url = new URL(text, "https://local.invalid");
     if (!["https:","http:"].includes(url.protocol) || text.startsWith("//") || (key === "canonical" && !/^https?:\/\//.test(text))) throw new Error("آدرس تصویر یا canonical معتبر نیست");
   }
   result[key] = text || (["title","slug","body","authorName"].includes(key) ? "" : null);
 }
 for (const key of ["title","slug","body"]) if ((!partial || key in data) && !result[key]) throw new Error("عنوان، نامک و متن الزامی است");
 if (result.slug && !/^[\p{L}\p{N}_-]+$/u.test(String(result.slug))) throw new Error("نامک فقط شامل حروف، اعداد و خط تیره باشد");
 for (const key of ["isPublished","isFeatured","noIndex"]) if (key in data) { if (typeof data[key] !== "boolean") throw new Error("وضعیت نامعتبر است"); result[key] = data[key]; }
 if ("categoryId" in data) { if (data.categoryId !== null && (!Number.isSafeInteger(data.categoryId) || Number(data.categoryId) <= 0)) throw new Error("دسته نامعتبر است"); result.categoryId = data.categoryId; }
 if ("readingMinutes" in data) { if (!Number.isSafeInteger(data.readingMinutes) || Number(data.readingMinutes) < 1 || Number(data.readingMinutes) > 10000) throw new Error("زمان مطالعه نامعتبر است"); result.readingMinutes = data.readingMinutes; }
 if ("tags" in data) { if (!Array.isArray(data.tags) || data.tags.length > 30 || data.tags.some(t => typeof t !== "string" || t.length > 80)) throw new Error("برچسب‌ها نامعتبرند"); result.tags = [...new Set(data.tags.map(t => t.trim()).filter(Boolean))]; }
 return result;
}
