/**
 * Widget catalog: metadata, default props and inspector field schemas.
 * Field types: text | textarea | number | select | color | switch | image | link
 */
import type { WidgetNode } from "./types";

export type FieldDef = {
  key: string;
  label: string;
  type: "text" | "textarea" | "number" | "select" | "color" | "switch" | "image";
  options?: { value: string; label: string }[];
  min?: number;
  max?: number;
  placeholder?: string;
  tab?: "content" | "style";
};

export type WidgetDef = {
  type: string;
  label: string;
  icon: string;
  description: string;
  category: "layout" | "basic" | "content" | "data" | "media";
  defaults: Record<string, unknown>;
  fields: FieldDef[];
};

const F = (
  key: string, label: string, type: FieldDef["type"], extra: Partial<FieldDef> = {},
): FieldDef => ({ key, label, type, ...extra });

export const WIDGETS: WidgetDef[] = [
  // ─── Layout ───
  {
    type: "section", label: "بخش (Section)", icon: "Layout", description: "ردیفی با ستون‌های قابل‌تغییر", category: "layout",
    defaults: {}, fields: [],
  },
  // ─── Basic ───
  {
    type: "heading", label: "عنوان", icon: "Text", description: "عنوان متنی با سایز و تراز دلخواه", category: "basic",
    defaults: { text: "عنوان شما", tag: "h2" },
    fields: [
      F("text", "متن عنوان", "text", { placeholder: "عنوان…" }),
      F("tag", "برچسب HTML", "select", { options: [{ value: "h1", label: "H1" }, { value: "h2", label: "H2" }, { value: "h3", label: "H3" }, { value: "p", label: "متن" }] }),
    ],
  },
  {
    type: "text", label: "متن", icon: "AlignRight", description: "پاراگراف متنی", category: "basic",
    defaults: { text: "متن خود را اینجا بنویسید…" },
    fields: [F("text", "متن", "textarea", { placeholder: "متن…" })],
  },
  {
    type: "image", label: "تصویر", icon: "Image", description: "تصویر با لینک و کپشن", category: "media",
    defaults: { src: "", alt: "", href: "", caption: "" },
    fields: [
      F("src", "آدرس تصویر", "image", { placeholder: "https://… یا /uploads/…" }),
      F("alt", "متن جایگزین", "text"),
      F("href", "لینک تصویر", "text", { placeholder: "/properties" }),
      F("caption", "کپشن", "text"),
    ],
  },
  {
    type: "button", label: "دکمه", icon: "Pointer", description: "دکمه لینک‌دار", category: "basic",
    defaults: { label: "دکمه", href: "#", variant: "primary" },
    fields: [
      F("label", "برچسب دکمه", "text"),
      F("href", "لینک", "text", { placeholder: "/properties" }),
      F("variant", "سبک", "select", { options: [{ value: "primary", label: "اصلی" }, { value: "secondary", label: "ثانویه" }, { value: "outline", label: "خطی" }, { value: "ghost", label: "شفاف" }] }),
    ],
  },
  {
    type: "iconBox", label: "جعبه آیکون", icon: "BadgeCheck", description: "آیکون + عنوان + توضیح", category: "basic",
    defaults: { icon: "BadgeCheck", title: "عنوان", description: "توضیح کوتاه…", href: "" },
    fields: [
      F("icon", "نام آیکون", "text", { placeholder: "BadgeCheck" }),
      F("title", "عنوان", "text"),
      F("description", "توضیح", "textarea"),
      F("href", "لینک", "text"),
    ],
  },
  {
    type: "spacer", label: "فاصله", icon: "Minus", description: "فاصله عمودی قابل‌تنظیم", category: "layout",
    defaults: { height: 32 },
    fields: [F("height", "ارتفاع (پیکسل)", "number", { min: 4, max: 200 })],
  },
  {
    type: "divider", label: "خط جداکننده", icon: "Square", description: "خط افقی جداکننده", category: "layout",
    defaults: { style: "solid" },
    fields: [F("style", "سبک خط", "select", { options: [{ value: "solid", label: "جامد" }, { value: "dashed", label: "خط‌چین" }, { value: "dotted", label: "نقطه‌ای" }] })],
  },
  // ─── Content ───
  {
    type: "hero", label: "بنر اصلی (Hero)", icon: "PresentationChart", description: "بنر بزرگ با جستجو و آمار", category: "content",
    defaults: { eyebrow: "", title: "خانه‌ی بعدی‌تان، از همین‌جا.", subtitle: "", imageUrl: "", showStats: true, showSearch: true },
    fields: [
      F("eyebrow", "برچسب بالای عنوان", "text"),
      F("title", "عنوان", "textarea"),
      F("subtitle", "زیرعنوان", "textarea"),
      F("imageUrl", "تصویر پس‌زمینه", "image"),
      F("showStats", "نمایش آمار", "switch"),
      F("showSearch", "نمایش جستجو", "switch"),
    ],
  },
  {
    type: "searchBox", label: "جعبه جستجو", icon: "SearchNormal1", description: "فرم جستجوی ملک و اقامتگاه", category: "content",
    defaults: { title: "جست‌وجوی ملک و اقامتگاه", subtitle: "مقصد و نوع موردنظرتان را انتخاب کنید." },
    fields: [F("title", "عنوان", "text"), F("subtitle", "زیرعنوان", "text")],
  },
  {
    type: "banner", label: "بنر تصویری", icon: "Gallery", description: "بنر دو طرفه با تصویر و دکمه‌ها", category: "content",
    defaults: { title: "", subtitle: "", imageUrl: "", buttonLabel: "", buttonHref: "/daily", secondaryLabel: "", secondaryHref: "" },
    fields: [
      F("title", "عنوان", "textarea"),
      F("subtitle", "توضیح", "textarea"),
      F("imageUrl", "تصویر", "image"),
      F("buttonLabel", "برچسب دکمه اصلی", "text"),
      F("buttonHref", "لینک دکمه اصلی", "text"),
      F("secondaryLabel", "برچسب دکمه دوم", "text"),
      F("secondaryHref", "لینک دکمه دوم", "text"),
    ],
  },
  {
    type: "statsRow", label: "ردیف آمار", icon: "Chart", description: "آمارهای کلیدی سامانه", category: "data",
    defaults: { title: "", showTitle: false },
    fields: [F("title", "عنوان", "text"), F("showTitle", "نمایش عنوان", "switch")],
  },
  {
    type: "whyUs", label: "چرا ما", icon: "Like1", description: "مزیت‌های سامانه", category: "content",
    defaults: { title: "چرا ما؟", subtitle: "" },
    fields: [F("title", "عنوان", "text"), F("subtitle", "زیرعنوان", "text")],
  },
  {
    type: "ctaCards", label: "کارت‌های ابزار", icon: "Grid9", description: "سه ابزار: نقشه، تخمین قیمت، کمیسیون", category: "content",
    defaults: { title: "", subtitle: "" },
    fields: [F("title", "عنوان", "text"), F("subtitle", "زیرعنوان", "text")],
  },
  {
    type: "html", label: "HTML سفارشی", icon: "Code", description: "کد HTML آزاد (با احتیاط استفاده شود)", category: "content",
    defaults: { html: "<p>کد HTML سفارشی…</p>" },
    fields: [F("html", "کد HTML", "textarea")],
  },
  // ─── Data ───
  {
    type: "categoryGrid", label: "شبکه دسته‌بندی‌ها", icon: "Category", description: "کاشی‌های دسته‌بندی از دیتابیس", category: "data",
    defaults: { title: "", subtitle: "", limit: 6, showAction: true },
    fields: [F("title", "عنوان", "text"), F("subtitle", "زیرعنوان", "text"), F("limit", "تعداد", "number", { min: 1, max: 12 }), F("showAction", "نمایش لینک مشاهده آگهی‌ها", "switch")],
  },
  {
    type: "featuredList", label: "آگهی‌های ویژه", icon: "Star", description: "آگهی‌های ویژه از دیتابیس", category: "data",
    defaults: { title: "", subtitle: "", limit: 4, showAction: true },
    fields: [F("title", "عنوان", "text"), F("subtitle", "زیرعنوان", "text"), F("limit", "تعداد", "number", { min: 1, max: 16 }), F("showAction", "نمایش دکمه مشاهده همه", "switch")],
  },
  {
    type: "latestList", label: "جدیدترین آگهی‌ها", icon: "Clock", description: "جدیدترین آگهی‌ها از دیتابیس", category: "data",
    defaults: { title: "", subtitle: "", limit: 8, showAction: true },
    fields: [F("title", "عنوان", "text"), F("subtitle", "زیرعنوان", "text"), F("limit", "تعداد", "number", { min: 1, max: 16 }), F("showAction", "نمایش دکمه مشاهده همه", "switch")],
  },
  {
    type: "blogList", label: "آخرین مقالات", icon: "Document", description: "کارت مقالات بلاگ", category: "data",
    defaults: { title: "آخرین مقالات", subtitle: "", limit: 3, showAction: true },
    fields: [F("title", "عنوان", "text"), F("subtitle", "زیرعنوان", "text"), F("limit", "تعداد", "number", { min: 1, max: 8 }), F("showAction", "نمایش دکمه همه مقالات", "switch")],
  },
  {
    type: "faqList", label: "سوالات متداول", icon: "Messages2", description: "آکاردئون پرسش‌های متداول", category: "data",
    defaults: { title: "پرسش‌های متداول", subtitle: "", showSupportLink: true },
    fields: [F("title", "عنوان", "text"), F("subtitle", "زیرعنوان", "text"), F("showSupportLink", "لینک پشتیبانی", "switch")],
  },
];

export const WIDGET_MAP: Record<string, WidgetDef> = Object.fromEntries(WIDGETS.map((w) => [w.type, w]));

export const CATEGORIES: { key: WidgetDef["category"]; label: string }[] = [
  { key: "layout", label: "چیدمان" },
  { key: "basic", label: "ابزارهای پایه" },
  { key: "content", label: "محتوا" },
  { key: "data", label: "داده‌های زنده" },
  { key: "media", label: "رسانه" },
];

export function widgetLabel(type: string): string {
  return WIDGET_MAP[type]?.label ?? type;
}
