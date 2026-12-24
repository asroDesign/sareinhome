"use client";

import { useState } from "react";
import { WIDGET_MAP, type FieldDef } from "@/lib/page-builder/catalog";
import type { SectionNode, WidgetNode, WidgetStyle } from "@/lib/page-builder/types";
import { CheckboxField, SelectInput, TextInput, TextareaInput } from "@/components/forms";
import { MediaUploadField } from "@/components/MediaUploadField";
import { Icon } from "@/components/Icon";

const COLUMN_PRESETS: { label: string; columns: number[] }[] = [
  { label: "۱ ستون", columns: [100] },
  { label: "۲ ستون مساوی", columns: [50, 50] },
  { label: "۳ ستون مساوی", columns: [33, 33, 34] },
  { label: "۶۶ / ۳۴", columns: [66, 34] },
  { label: "۳۴ / ۶۶", columns: [34, 66] },
  { label: "۲۵ / ۷۵", columns: [25, 75] },
  { label: "۷۵ / ۲۵", columns: [75, 25] },
];

/** Upload an image, or paste the address of one. */
function ImageInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div className="space-y-2">
      <MediaUploadField label="بارگذاری تصویر" purpose="page" value={value} onChange={(v) => onChange(String(v))} />
      <TextInput value={value} onChange={(e) => onChange(e.target.value)} placeholder="یا نشانی تصویر: https://…" className="w-full" dir="ltr" aria-label="نشانی تصویر" />
    </div>
  );
}

function FieldRow({ def, value, onChange }: { def: FieldDef; value: unknown; onChange: (v: unknown) => void }) {
  const common = { placeholder: def.placeholder ?? "" };
  switch (def.type) {
    case "text":
      return <TextInput value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} {...common} className="w-full" />;
    case "textarea":
      return <TextareaInput value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} {...common} rows={3} className="w-full" />;
    case "number":
      return <TextInput type="number" value={String(value ?? "")} min={def.min} max={def.max} onChange={(e) => onChange(Number(e.target.value))} className="w-full" />;
    case "select":
      return (
        <SelectInput value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} className="w-full">
          {(def.options ?? []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </SelectInput>
      );
    case "switch":
      return <CheckboxField checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} label="" />;
    case "color":
      return (
        <div className="flex items-center gap-2">
          <input type="color" value={typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value) ? value : "#ffffff"} onChange={(e) => onChange(e.target.value)} className="h-9 w-10 cursor-pointer rounded-field border border-base-300 bg-base-100" />
          <TextInput value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} className="w-full" />
        </div>
      );
    case "image":
      return <ImageInput value={String(value ?? "")} onChange={onChange} />;
    default:
      return null;
  }
}

function StyleFields({ widget, onChange }: { widget: WidgetNode; onChange: (key: string, value: unknown) => void }) {
  const s = widget.style;
  const num = (key: keyof WidgetStyle, label: string) => (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-base-content/70">{label}</span>
      <TextInput type="number" value={String(s[key] ?? "")} placeholder="خالی = پیش‌فرض" onChange={(e) => onChange(key, e.target.value === "" ? undefined : Number(e.target.value))} className="w-full" />
    </label>
  );
  return (
    <div className="space-y-3">
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-base-content/70">تراز افقی</span>
        <SelectInput value={s.align ?? "start"} onChange={(e) => onChange("align", e.target.value)} className="w-full">
          <option value="start">راست / شروع</option><option value="center">وسط</option><option value="end">چپ / پایان</option>
        </SelectInput>
      </label>
      <div className="grid grid-cols-2 gap-2">
        {num("paddingTop", "فاصله بالا")}
        {num("paddingBottom", "فاصله پایین")}
        {num("paddingX", "فاصله افقی")}
        {num("marginBottom", "حاشیه پایین")}
        {num("fontSize", "سایز فونت")}
        {num("fontWeight", "ضخامت فونت")}
        {num("borderRadius", "گردی گوشه")}
      </div>
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-base-content/70">پس‌زمینه</span>
        <FieldRow def={{ key: "background", label: "", type: "color" }} value={s.background ?? ""} onChange={(v) => onChange("background", v || "")} />
      </label>
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-base-content/70">رنگ متن</span>
        <FieldRow def={{ key: "color", label: "", type: "color" }} value={s.color ?? ""} onChange={(v) => onChange("color", v || "")} />
      </label>
    </div>
  );
}

export function WidgetInspector({ widget, onChangeProps, onChangeStyle, onToggleHidden, onDuplicate, onDelete }: {
  widget: WidgetNode;
  onChangeProps: (key: string, value: unknown) => void;
  onChangeStyle: (key: string, value: unknown) => void;
  onToggleHidden: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const def = WIDGET_MAP[widget.type];
  const [tab, setTab] = useState<"content" | "style" | "advanced">("content");
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="grid h-8 w-8 place-items-center rounded-field bg-primary/10 text-primary"><Icon name={def?.icon as never ?? "Layout"} size={16} /></span>
        <div className="leading-tight">
          <div className="text-sm font-semibold">{def?.label ?? widget.type}</div>
          <div className="text-2xs text-base-content/60">ویدجت انتخاب‌شده</div>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-1">
        {([["content", "محتوا"], ["style", "استایل"], ["advanced", "پیشرفته"]] as const).map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} type="button" aria-pressed={tab === key} className={`btn btn-sm px-0 ${tab === key ? "btn-primary btn-soft" : "btn-ghost"}`}>{label}</button>
        ))}
      </div>
      {tab === "content" ? (
        <div className="space-y-3">
          {(def?.fields ?? []).map((f) => {
            // A label around the upload button would open the file dialog on any click.
            const Row = f.type === "image" ? "div" : "label";
            return (
              <Row key={f.key} className="block">
                <span className="mb-1 block text-xs font-medium text-base-content/70">{f.label}</span>
                <FieldRow def={f} value={widget.props[f.key]} onChange={(v) => onChangeProps(f.key, v)} />
              </Row>
            );
          })}
          {!def?.fields.length ? <p className="text-xs text-base-content/60">این ویدجت فیلد محتوایی ندارد.</p> : null}
        </div>
      ) : tab === "style" ? (
        <StyleFields widget={widget} onChange={onChangeStyle} />
      ) : (
        <div className="space-y-2">
          <button onClick={onToggleHidden} className="btn btn-outline btn-sm btn-block">{widget.hidden ? "نمایش ویدجت" : "مخفی کردن ویدجت"}</button>
          <button onClick={onDuplicate} className="btn btn-outline btn-sm btn-block">تکثیر ویدجت</button>
          <button onClick={onDelete} className="btn btn-error btn-outline btn-sm btn-block">حذف ویدجت</button>
          <p className="text-xs leading-5 text-base-content/60">نکته: ویدجت‌های مخفی در پیش‌نمایش و سایت نمایش داده نمی‌شوند.</p>
        </div>
      )}
    </div>
  );
}

export function SectionInspector({ section, onChangeLayout, onChangeColumns, onToggleHidden, onDuplicate, onDelete, onMoveUp, onMoveDown }: {
  section: SectionNode;
  onChangeLayout: (key: string, value: unknown) => void;
  onChangeColumns: (columns: number[]) => void;
  onToggleHidden: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}) {
  const l = section.layout;
  const num = (key: string, label: string, value: number | undefined) => (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-base-content/70">{label}</span>
      <TextInput type="number" value={String(value ?? "")} placeholder="پیش‌فرض" onChange={(e) => onChangeLayout(key, e.target.value === "" ? undefined : Number(e.target.value))} className="w-full" />
    </label>
  );
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="grid h-8 w-8 place-items-center rounded-field bg-primary/10 text-primary"><Icon name="Layout" size={16} /></span>
        <div className="leading-tight"><div className="text-sm font-semibold">بخش</div><div className="text-2xs text-base-content/60">{section.columns.length} ستون • {section.columns.flat().length} ویدجت</div></div>
      </div>
      <div>
        <span className="mb-1 block text-xs font-medium text-base-content/70">چیدمان ستون‌ها</span>
        <div className="grid grid-cols-2 gap-1.5">
          {COLUMN_PRESETS.map((preset) => (
            <button key={preset.label} onClick={() => onChangeColumns(preset.columns)} className={`rounded-field border px-2 py-1.5 text-xs font-medium ${JSON.stringify(l.columns) === JSON.stringify(preset.columns) ? "border-primary bg-primary/10 text-primary" : "border-base-300 text-base-content/70"}`}>{preset.label}</button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {num("gap", "فاصله ستون‌ها", l.gap)}
        {num("paddingTop", "فاصله بالا", l.paddingTop)}
        {num("paddingBottom", "فاصله پایین", l.paddingBottom)}
        {num("paddingX", "فاصله افقی", l.paddingX)}
      </div>
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-base-content/70">رنگ پس‌زمینه</span>
        <FieldRow def={{ key: "background", label: "", type: "color" }} value={l.background ?? ""} onChange={(v) => onChangeLayout("background", v || "")} />
      </label>
      <div className="block">
        <span className="mb-1 block text-xs font-medium text-base-content/70">تصویر پس‌زمینه (اختیاری)</span>
        <ImageInput value={l.backgroundImage ?? ""} onChange={(v) => onChangeLayout("backgroundImage", v)} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-base-content/70">ظرف</span>
          <SelectInput value={l.container ?? "boxed"} onChange={(e) => onChangeLayout("container", e.target.value)} className="w-full">
            <option value="boxed">مرکزی (حداکثر عرض)</option><option value="full">تمام عرض</option>
          </SelectInput>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-base-content/70">جهت</span>
          <SelectInput value={l.direction ?? "rtl"} onChange={(e) => onChangeLayout("direction", e.target.value)} className="w-full">
            <option value="rtl">راست به چپ</option><option value="ltr">چپ به راست</option>
          </SelectInput>
        </label>
      </div>
      <div className="grid grid-cols-2 gap-1.5 pt-1">
        <button onClick={onMoveUp} className="btn btn-outline btn-sm">بالا بردن</button>
        <button onClick={onMoveDown} className="btn btn-outline btn-sm">پایین بردن</button>
        <button onClick={onToggleHidden} className="btn btn-outline btn-sm">{section.hidden ? "نمایش بخش" : "مخفی کردن بخش"}</button>
        <button onClick={onDuplicate} className="btn btn-outline btn-sm">تکثیر بخش</button>
      </div>
      <button onClick={onDelete} className="btn btn-error btn-outline btn-sm btn-block">حذف بخش</button>
    </div>
  );
}
