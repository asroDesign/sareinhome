"use client";

import { Node } from "@tiptap/core";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import TextAlign from "@tiptap/extension-text-align";
import { TableKit } from "@tiptap/extension-table";
import { useRef, useState } from "react";
import { uploadMediaFile } from "@/components/MediaUploadField";
import { aparatEmbedUrl, renderRichContent } from "@/lib/rich-content";

type Props = { value: string; onChange: (value: string) => void; purpose: "property" | "blog"; label?: string; packageId?: number };

const AparatVideo = Node.create({
  name: "aparatVideo",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes() { return { src: { default: null } }; },
  parseHTML() {
    const readSrc = (element: HTMLElement) => aparatEmbedUrl(element.getAttribute("data-aparat-src") || element.getAttribute("src") || "");
    return [
      { tag: "div[data-aparat-src]", getAttrs: (element) => ({ src: readSrc(element as HTMLElement) }) },
      { tag: "iframe[src]", getAttrs: (element) => ({ src: readSrc(element as HTMLElement) }) },
    ];
  },
  renderHTML({ HTMLAttributes }) {
    const src = aparatEmbedUrl(String(HTMLAttributes.src ?? ""));
    if (!src) return ["div", { class: "aparat-embed-invalid" }];
    return ["div", { class: "aparat-embed", "data-aparat-src": src }, ["iframe", {
      src,
      title: "ویدیوی آپارات",
      loading: "lazy",
      allow: "fullscreen; picture-in-picture",
      allowfullscreen: "",
      referrerpolicy: "strict-origin-when-cross-origin",
    }]];
  },
});

const extensions = [
  StarterKit.configure({ link: { openOnClick: false, autolink: true } }),
  Image.configure({
    allowBase64: false,
    resize: { enabled: true, alwaysPreserveAspectRatio: true, minWidth: 120, minHeight: 80 },
    HTMLAttributes: { class: "rich-content-image" },
  }),
  TextAlign.configure({ types: ["heading", "paragraph"] }),
  TableKit.configure({ table: { resizable: true, renderWrapper: true } }),
  AparatVideo,
];

function asEditorHtml(value: string) {
  if (!value.trim()) return "<p></p>";
  if (/<\/?[a-z][^>]*>/i.test(value)) return value;
  return renderRichContent(value);
}

function toolbarButton(active = false) {
  return `inline-flex min-h-9 items-center justify-center rounded-lg px-2.5 text-xs font-bold transition ${active ? "bg-success/10 text-success" : "text-base-content/70 hover:bg-base-100 hover:text-base-content"}`;
}

export function RichTextEditor({ value, onChange, purpose, label = "توضیحات", packageId }: Props) {
  const imageInput = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const editor = useEditor({
    extensions,
    content: asEditorHtml(value),
    immediatelyRender: false,
    onUpdate: ({ editor: currentEditor }) => onChange(currentEditor.getHTML()),
  });

  const toolbarState = useEditorState({
    editor,
    selector: ({ editor: currentEditor }) => ({
      bold: currentEditor?.isActive("bold") ?? false,
      italic: currentEditor?.isActive("italic") ?? false,
      underline: currentEditor?.isActive("underline") ?? false,
      heading2: currentEditor?.isActive("heading", { level: 2 }) ?? false,
    }),
  });

  const run = (action: (current: NonNullable<typeof editor>) => void) => {
    if (!editor || busy || preview) return;
    action(editor);
  };
  const addLink = () => {
    if (!editor || busy || preview) return;
    const value = window.prompt("پیوند کامل را وارد کنید:");
    if (!value?.trim()) return;
    try {
      const url = new URL(value.trim());
      if (!["http:", "https:"].includes(url.protocol)) throw new Error();
      editor.chain().focus().extendMarkRange("link").setLink({ href: url.href, target: "_blank", rel: "noopener noreferrer nofollow" }).run();
    } catch { setError("پیوند باید با http یا https شروع شود."); }
  };
  const addAparat = () => {
    if (!editor || busy || preview) return;
    const value = window.prompt("پیوند ویدیوی آپارات را وارد کنید (برای نمونه aparat.com/v/شناسه):");
    if (!value) return;
    const src = aparatEmbedUrl(value);
    if (!src) { setError("پیوند معتبر آپارات با شناسهٔ ویدیو وارد کنید."); return; }
    setError("");
    editor.chain().focus().insertContent({ type: "aparatVideo", attrs: { src } }).run();
  };
  const uploadInlineImage = async (file: File | undefined) => {
    if (!file || !editor) return;
    setBusy(true); setError("");
    try {
      const media = await uploadMediaFile(file, purpose, packageId);
      editor.chain().focus().setImage({ src: media.url, alt: file.name.replace(/\.[^.]+$/, "").replace(/[\]\\\r\n]/g, " ") }).run();
    } catch (e) { setError(e instanceof Error ? e.message : "بارگذاری تصویر ناموفق بود."); }
    finally { setBusy(false); if (imageInput.current) imageInput.current.value = ""; }
  };

  const button = (label: string, action: () => void, active = false, title = label) => <button type="button" key={label} title={title} aria-label={title} aria-pressed={active} disabled={!editor || busy || preview} onMouseDown={(event) => event.preventDefault()} onClick={action} className={`${toolbarButton(active)} disabled:cursor-not-allowed disabled:opacity-40`}>{label}</button>;

  return <div dir="rtl" className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-base-300 px-3 py-3">
      <div><div className="text-sm font-bold text-base-content">{label}</div><p className="mt-1 text-[10px] text-base-content/60">ویرایشگر پیشرفتهٔ TipTap</p></div>
      <div className="flex rounded-xl bg-base-200 p-1"><button type="button" onClick={() => { setPreview(false); editor?.setEditable(true); }} className={`rounded-lg px-3 py-1.5 text-[11px] font-bold ${!preview ? "bg-base-100 text-base-content shadow-sm" : "text-base-content/60"}`}>ویرایش</button><button type="button" onClick={() => { setPreview(true); editor?.setEditable(false); }} className={`rounded-lg px-3 py-1.5 text-[11px] font-bold ${preview ? "bg-base-100 text-base-content shadow-sm" : "text-base-content/60"}`}>پیش‌نمایش</button></div>
    </div>
    <div className="flex flex-wrap items-center gap-1 border-b border-base-300 bg-base-200/60 p-2">
      {button("H2", () => run((current) => current.chain().focus().toggleHeading({ level: 2 }).run()), toolbarState?.heading2, "تیتر ۲")}
      {button("H3", () => run((current) => current.chain().focus().toggleHeading({ level: 3 }).run()), false, "تیتر ۳")}
      {button("B", () => run((current) => current.chain().focus().toggleBold().run()), toolbarState?.bold, "پررنگ")}
      {button("I", () => run((current) => current.chain().focus().toggleItalic().run()), toolbarState?.italic, "کج")}
      {button("U", () => run((current) => current.chain().focus().toggleUnderline().run()), toolbarState?.underline, "زیرخط")}
      {button("S", () => run((current) => current.chain().focus().toggleStrike().run()), false, "خط‌خورده")}
      <span className="mx-1 h-6 border-r border-base-300" />
      {button("راست‌چین", () => run((current) => current.chain().focus().setTextAlign("right").run()))}
      {button("وسط‌چین", () => run((current) => current.chain().focus().setTextAlign("center").run()))}
      {button("چپ‌چین", () => run((current) => current.chain().focus().setTextAlign("left").run()))}
      {button("فهرست", () => run((current) => current.chain().focus().toggleBulletList().run()))}
      {button("شماره‌دار", () => run((current) => current.chain().focus().toggleOrderedList().run()))}
      {button("نقل‌قول", () => run((current) => current.chain().focus().toggleBlockquote().run()))}
      {button("جدول", () => run((current) => current.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()))}
      <span className="mx-1 h-6 border-r border-base-300" />
      {button("پیوند", addLink)}
      {button("تصویر", () => imageInput.current?.click())}
      {button("ویدیو آپارات", addAparat)}
      {button("خط جداکننده", () => run((current) => current.chain().focus().setHorizontalRule().run()))}
      <input ref={imageInput} type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif" hidden onChange={(event) => void uploadInlineImage(event.target.files?.[0])} />
    </div>
    {error && <div role="alert" className="mx-4 mt-3 rounded-lg bg-error/10 px-3 py-2 text-xs text-error">{error}</div>}
    {busy && <div className="mx-4 mt-3 text-xs text-base-content/60">تصویر در حال بارگذاری است…</div>}
    <div className={`rich-editor-content ${preview ? "is-preview" : ""}`}>
      {editor ? <EditorContent editor={editor} className="min-h-64 px-5 py-4 text-sm leading-8 text-base-content" /> : <div className="min-h-64 p-5 text-sm text-base-content/65">ویرایشگر در حال آماده‌سازی است…</div>}
    </div>
    <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-base-300 bg-base-200/60 px-4 py-3 text-[10px] leading-5 text-base-content/60"><span>قالب‌بندی، جدول، بارگذاری تصویر و جاسازی آپارات</span><span>{purpose === "blog" ? "متن مقاله" : "توضیحات آگهی"} در پیش‌نمایش با همین قالب نمایش داده می‌شود.</span></div>
  </div>;
}
