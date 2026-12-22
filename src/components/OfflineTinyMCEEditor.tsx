"use client";

import { useEffect, useId, useRef, useState } from "react";
import { uploadMediaFile } from "@/components/MediaUploadField";
import { aparatEmbedUrl } from "@/lib/rich-content";
import { TextareaInput } from "@/components/forms";

type TinyMceBlobInfo = { blob: () => Blob; filename: () => string };
type TinyMceEditor = {
  getContent: () => string;
  setContent: (value: string) => void;
  insertContent: (value: string) => void;
  on: (events: string, callback: () => void) => void;
  remove: () => void;
  ui: { registry: { addButton: (name: string, options: { text: string; tooltip?: string; onAction: () => void }) => void } };
};
type TinyMceApi = { init: (options: Record<string, unknown>) => Promise<TinyMceEditor[]> };

declare global {
  interface Window { tinymce?: TinyMceApi }
}

let tinymcePromise: Promise<TinyMceApi> | null = null;

function loadTinyMce() {
  if (window.tinymce) return Promise.resolve(window.tinymce);
  if (!tinymcePromise) {
    tinymcePromise = new Promise<TinyMceApi>((resolve, reject) => {
      const existing = document.querySelector<HTMLScriptElement>("script[data-local-tinymce]");
      const script = existing ?? document.createElement("script");
      script.dataset.localTinymce = "true";
      script.src = "/vendor/tinymce/tinymce.min.js";
      script.onload = () => window.tinymce ? resolve(window.tinymce) : reject(new Error("TinyMCE بارگذاری نشد."));
      script.onerror = () => reject(new Error("فایل‌های محلی ویرایشگر بارگذاری نشدند."));
      if (!existing) document.head.appendChild(script);
    }).catch((error) => {
      tinymcePromise = null;
      throw error;
    });
  }
  return tinymcePromise;
}

type Props = {
  value: string;
  onChange: (value: string) => void;
  purpose: "blog" | "property";
  label: string;
  packageId?: number;
};

export function OfflineTinyMCEEditor({ value, onChange, purpose, label, packageId }: Props) {
  const id = `offline-editor-${useId().replace(/:/g, "")}`;
  const textarea = useRef<HTMLTextAreaElement>(null);
  const editorRef = useRef<TinyMceEditor | null>(null);
  const valueRef = useRef(value);
  const onChangeRef = useRef(onChange);
  const packageIdRef = useRef(packageId);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  valueRef.current = value;
  onChangeRef.current = onChange;
  packageIdRef.current = packageId;

  useEffect(() => {
    let cancelled = false;
    let activeEditor: TinyMceEditor | null = null;

    const initialize = async () => {
      try {
        const tinymce = await loadTinyMce();
        if (cancelled || !textarea.current) return;
        const editors = await tinymce.init({
          target: textarea.current,
          base_url: "/vendor/tinymce",
          suffix: ".min",
          height: 440,
          menubar: "edit insert view format table tools",
          plugins: "advlist autolink charmap code directionality fullscreen hr image link lists media pagebreak paste preview searchreplace table wordcount",
          toolbar: "formatselect | bold italic underline strikethrough | forecolor backcolor | link image media | alignleft aligncenter alignright alignjustify | numlist bullist outdent indent | blockquote table hr | ltr rtl | undo redo | aparat code fullscreen preview",
          toolbar_drawer: "sliding",
          directionality: "rtl",
          relative_urls: false,
          remove_script_host: true,
          convert_urls: false,
          branding: false,
          promotion: false,
          image_caption: true,
          image_advtab: false,
          object_resizing: true,
          paste_data_images: true,
          content_style: `
            @font-face { font-family: Vazirmatn; src: url('/fonts/Vazirmatn-Regular.woff2') format('woff2'); font-style: normal; font-weight: 400; font-display: swap; }
            @font-face { font-family: Vazirmatn; src: url('/fonts/Vazirmatn-Medium.woff2') format('woff2'); font-style: normal; font-weight: 500; font-display: swap; }
            @font-face { font-family: Vazirmatn; src: url('/fonts/Vazirmatn-SemiBold.woff2') format('woff2'); font-style: normal; font-weight: 600; font-display: swap; }
            @font-face { font-family: Vazirmatn; src: url('/fonts/Vazirmatn-Bold.woff2') format('woff2'); font-style: normal; font-weight: 700; font-display: swap; }
            @font-face { font-family: Vazirmatn; src: url('/fonts/Vazirmatn-ExtraBold.woff2') format('woff2'); font-style: normal; font-weight: 800; font-display: swap; }
            @font-face { font-family: Vazirmatn; src: url('/fonts/Vazirmatn-Black.woff2') format('woff2'); font-style: normal; font-weight: 900; font-display: swap; }
            body { direction: rtl; text-align: right; font-family: Vazirmatn, Tahoma, Arial, sans-serif; font-size: 14px; line-height: 1.9; }
            img { max-width: 100%; height: auto; }
            .aparat-embed { position: relative; width: 100%; aspect-ratio: 16 / 9; }
            .aparat-embed iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
          `,
          images_upload_handler: (blobInfo: TinyMceBlobInfo, success: (url: string) => void, failure: (message: string) => void) => {
            void uploadMediaFile(new File([blobInfo.blob()], blobInfo.filename(), { type: blobInfo.blob().type || "image/jpeg" }), purpose, packageIdRef.current)
              .then((media) => success(media.url))
              .catch((uploadError: unknown) => failure(uploadError instanceof Error ? uploadError.message : "بارگذاری تصویر انجام نشد."));
          },
          file_picker_types: "image",
          file_picker_callback: (callback: (url: string, metadata?: { alt?: string }) => void) => {
            const input = document.createElement("input");
            input.type = "file";
            input.accept = "image/jpeg,image/png,image/webp,image/avif,image/gif";
            input.onchange = () => {
              const file = input.files?.[0];
              if (!file) return;
              void uploadMediaFile(file, purpose, packageIdRef.current)
                .then((media) => callback(media.url, { alt: file.name.replace(/\.[^.]+$/, "") }))
                .catch((uploadError: unknown) => setError(uploadError instanceof Error ? uploadError.message : "بارگذاری تصویر انجام نشد."));
            };
            input.click();
          },
          setup: (editor: TinyMceEditor) => {
            editor.ui.registry.addButton("aparat", {
              text: "ویدیو آپارات",
              tooltip: "جاسازی ویدیوی آپارات",
              onAction: () => {
                const rawUrl = window.prompt("پیوند ویدیوی آپارات را وارد کنید:");
                if (!rawUrl) return;
                const src = aparatEmbedUrl(rawUrl);
                if (!src) {
                  setError("پیوند معتبر آپارات با شناسهٔ ویدیو وارد کنید.");
                  return;
                }
                setError("");
                editor.insertContent(`<div class="aparat-embed" data-aparat-src="${src}"><iframe src="${src}" title="ویدیوی آپارات" loading="lazy" allow="fullscreen; picture-in-picture" allowfullscreen="true"></iframe></div><p></p>`);
              },
            });
            editor.on("change input undo redo keyup SetContent", () => onChangeRef.current(editor.getContent()));
          },
        });
        activeEditor = editors[0] ?? null;
        if (cancelled) {
          activeEditor?.remove();
          return;
        }
        editorRef.current = activeEditor;
        if (activeEditor && activeEditor.getContent() !== valueRef.current) activeEditor.setContent(valueRef.current);
        setLoading(false);
      } catch (initializationError) {
        if (!cancelled) {
          setError(initializationError instanceof Error ? initializationError.message : "راه‌اندازی ویرایشگر انجام نشد.");
          setLoading(false);
        }
      }
    };

    void initialize();
    return () => {
      cancelled = true;
      activeEditor?.remove();
      editorRef.current = null;
    };
  }, [purpose]);

  useEffect(() => {
    const editor = editorRef.current;
    if (editor && editor.getContent() !== value) editor.setContent(value);
  }, [value]);

  return <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm" dir="rtl">
    <div className="flex items-center justify-between gap-3 border-b border-base-300 px-4 py-3">
      <div><h3 className="text-sm font-bold text-base-content">{label}</h3><p className="mt-1 text-[10px] text-base-content/60">ویرایشگر آفلاین TinyMCE · بارگذاری تصویر و جاسازی آپارات</p></div>
      {loading ? <span className="text-xs text-base-content/60">در حال آماده‌سازی…</span> : null}
    </div>
    <TextareaInput ref={textarea} id={id} defaultValue={value} aria-label={label} />
    {error ? <p role="alert" className="border-t border-error/30 bg-error/10 px-4 py-2 text-xs text-error">{error}</p> : null}
  </div>;
}
