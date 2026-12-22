/**
 * Page-builder document model (Elementor-style).
 *
 * A page is a list of sections. Each section has 1–3 columns; each column
 * holds an ordered list of widgets. The whole document is stored as JSON
 * in `page_builder_docs` (draft + published copies).
 */

export type WidgetStyle = {
  align?: "start" | "center" | "end";
  paddingTop?: number;
  paddingBottom?: number;
  paddingX?: number;
  marginBottom?: number;
  background?: string; // "" = transparent
  color?: string; // text color, "" = inherit
  fontSize?: number;
  fontWeight?: number;
  borderRadius?: number;
  width?: "full" | "auto";
};

export type WidgetNode = {
  id: string;
  type: string;
  props: Record<string, string | number | boolean | string[] | { [k: string]: unknown }[]>;
  style: WidgetStyle;
  hidden?: boolean;
  locked?: boolean;
};

export type SectionLayout = {
  /** Column widths as percentages, e.g. [50, 50] or [33, 33, 33]. */
  columns: number[];
  gap?: number;
  paddingTop?: number;
  paddingBottom?: number;
  paddingX?: number;
  background?: string;
  backgroundImage?: string;
  container?: "full" | "boxed"; // boxed = max-w-7xl centered
  direction?: "rtl" | "ltr";
};

export type SectionNode = {
  id: string;
  type: "section";
  layout: SectionLayout;
  /** columns[i] = widgets in column i */
  columns: WidgetNode[][];
  hidden?: boolean;
  locked?: boolean;
};

export type PageDocument = {
  version: 1;
  sections: SectionNode[];
};

export function uid(prefix = "n"): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-4)}`;
}

export function createSection(columns: number[] = [100]): SectionNode {
  return {
    id: uid("sec"),
    type: "section",
    layout: {
      columns: [...columns],
      gap: 24,
      paddingTop: 48,
      paddingBottom: 48,
      paddingX: 16,
      background: "",
      container: "boxed",
      direction: "rtl",
    },
    columns: columns.map(() => []),
  };
}

export function createWidget(type: string, defaults: Record<string, unknown> = {}): WidgetNode {
  return {
    id: uid("w"),
    type,
    props: { ...defaults } as WidgetNode["props"],
    style: {},
  };
}

export const DEFAULT_HOME_DOC: PageDocument = {
  version: 1,
  sections: [
    (() => {
      const s = createSection([100]);
      s.columns[0].push(createWidget("hero", {
        eyebrow: "خرید، اجاره و اقامت در یک جا",
        title: "خانه‌ی بعدی‌تان، از همین‌جا.",
        subtitle: "برای خرید، اجاره یا چند روز اقامت، گزینه‌های واقعی را پیدا کنید و با خیال آسوده انتخاب کنید.",
        imageUrl: "",
        showStats: true,
        showSearch: true,
      }));
      return s;
    })(),
    (() => {
      const s = createSection([100]);
      s.columns[0].push(createWidget("categoryGrid", { title: "اول مقصد را انتخاب کنید", subtitle: "دسته‌بندی‌های پرجست‌وجو برای شروع سریع‌تر", limit: 6, showAction: true }));
      return s;
    })(),
    (() => {
      const s = createSection([100]);
      s.layout.background = "";
      s.columns[0].push(createWidget("featuredList", { title: "منتخب‌های امروز", subtitle: "آگهی‌هایی که برای بررسی بیشتر پیشنهاد می‌کنیم", limit: 4, showAction: true }));
      return s;
    })(),
    (() => {
      const s = createSection([100]);
      s.columns[0].push(createWidget("banner", {
        title: "چند روز، در جای دلخواهتان.",
        subtitle: "اقامتگاه روزانه را با مقصد و تاریخ سفر پیدا کنید یا با یک استعلام، پیشنهاد چند میزبان را یک‌جا ببینید.",
        imageUrl: "",
        buttonLabel: "جست‌وجوی اقامتگاه",
        buttonHref: "/daily",
        secondaryLabel: "استعلام هوشمند",
        secondaryHref: "/inquiry",
      }));
      return s;
    })(),
    (() => {
      const s = createSection([100]);
      s.columns[0].push(createWidget("latestList", { title: "تازه به بازار آمده‌اند", subtitle: "جدیدترین آگهی‌های ثبت‌شده", limit: 8, showAction: true }));
      return s;
    })(),
    (() => {
      const s = createSection([33, 33, 34]);
      s.columns[0].push(createWidget("ctaCards", { title: "ابزارهای کاربردی", subtitle: "اطلاعات بیشتر، انتخاب مطمئن‌تر" }));
      return s;
    })(),
    (() => {
      const s = createSection([100]);
      s.columns[0].push(createWidget("faqList", { title: "پرسش‌های متداول", subtitle: "پاسخ به رایج‌ترین پرسش‌های شما", showSupportLink: true }));
      return s;
    })(),
  ],
};

export function parseDocument(raw: unknown): PageDocument {
  if (raw && typeof raw === "object" && "sections" in raw && Array.isArray((raw as { sections: unknown }).sections)) {
    const doc = raw as PageDocument;
    if (doc.sections.every((s) => s && typeof s === "object" && "columns" in s)) return doc;
  }
  return structuredClone(DEFAULT_HOME_DOC);
}
