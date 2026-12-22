"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CATEGORIES, WIDGETS, WIDGET_MAP, type FieldDef } from "@/lib/page-builder/catalog";
import {
  addSection, addWidget, duplicateSection, duplicateWidget, locateWidget, moveSection, moveWidget,
  patchSectionLayout, patchWidgetProps, patchWidgetStyle, removeSection, removeWidget, setColumnLayout, updateSection,
} from "@/lib/page-builder/doc";
import type { PageDocument, SectionNode, WidgetNode, WidgetStyle } from "@/lib/page-builder/types";
import { CheckboxField, SelectInput, TextInput, TextareaInput } from "@/components/forms";
import { Icon } from "@/components/Icon";
import { WidgetView, type PreviewData } from "./PreviewRenderer";

type Selection = { kind: "section" | "widget"; id: string } | null;
type DropIndicator =
  | { kind: "section"; index: number }
  | { kind: "column"; sectionId: string; col: number; index: number }
  | null;

type DragPayload =
  | { source: "panel"; type: string }
  | { source: "widget"; id: string }
  | { source: "section"; id: string };

const COLUMN_PRESETS: { label: string; columns: number[] }[] = [
  { label: "۱ ستون", columns: [100] },
  { label: "۲ ستون مساوی", columns: [50, 50] },
  { label: "۳ ستون مساوی", columns: [33, 33, 34] },
  { label: "۶۶ / ۳۴", columns: [66, 34] },
  { label: "۳۴ / ۶۶", columns: [34, 66] },
  { label: "۲۵ / ۷۵", columns: [25, 75] },
  { label: "۷۵ / ۲۵", columns: [75, 25] },
];

function readPayload(e: React.DragEvent): DragPayload | null {
  try {
    const raw = e.dataTransfer.getData("application/x-page-builder");
    if (raw) return JSON.parse(raw) as DragPayload;
  } catch { /* ignore */ }
  return null;
}

function setPayload(e: React.DragEvent, payload: DragPayload) {
  e.dataTransfer.setData("application/x-page-builder", JSON.stringify(payload));
  e.dataTransfer.effectAllowed = payload.source === "panel" ? "copy" : "move";
}

export default function PageBuilderClient({ initialDraft, initialPublishedAt }: { initialDraft: PageDocument; initialPublishedAt: string | null }) {
  const [doc, setDoc] = useState<PageDocument>(initialDraft);
  const [past, setPast] = useState<PageDocument[]>([]);
  const [future, setFuture] = useState<PageDocument[]>([]);
  const [selection, setSelection] = useState<Selection>(null);
  const [device, setDevice] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [dragging, setDragging] = useState(false);
  const [indicator, setIndicator] = useState<DropIndicator>(null);
  const [previewData, setPreviewData] = useState<PreviewData | null>(null);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishedAt, setPublishedAt] = useState<string | null>(initialPublishedAt);
  const [notice, setNotice] = useState("");
  const [openCategory, setOpenCategory] = useState<string>("layout");

  const docRef = useRef(doc);
  useEffect(() => { docRef.current = doc; }, [doc]);
  const [lastSavedJson, setLastSavedJson] = useState(() => JSON.stringify(initialDraft));
  const historyBurstRef = useRef<{ doc: PageDocument; timer: ReturnType<typeof setTimeout> } | null>(null);

  const dirty = useMemo(() => JSON.stringify(doc) !== lastSavedJson, [doc, lastSavedJson]);

  // Load live preview data once.
  useEffect(() => {
    fetch("/api/admin/page-builder/preview-data").then(async (r) => {
      const d = await r.json().catch(() => null);
      if (d?.ok) setPreviewData(d.data);
    }).catch(() => undefined);
  }, []);

  const showNotice = useCallback((msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 3200);
  }, []);

  /** Structural change: pushes a history snapshot. */
  const commit = useCallback((next: PageDocument) => {
    setPast((p) => [...p.slice(-49), docRef.current]);
    setFuture([]);
    setDoc(next);
  }, []);

  /** Live inspector edit: history is debounced per editing burst. */
  const edit = useCallback((next: PageDocument) => {
    if (!historyBurstRef.current) {
      historyBurstRef.current = { doc: docRef.current, timer: setTimeout(() => {
        if (historyBurstRef.current) {
          setPast((p) => [...p.slice(-49), historyBurstRef.current!.doc]);
          setFuture([]);
          historyBurstRef.current = null;
        }
      }, 700) };
    }
    setDoc(next);
  }, []);

  const undo = useCallback(() => {
    setPast((p) => {
      if (!p.length) return p;
      const prev = p[p.length - 1];
      setFuture((f) => [docRef.current, ...f]);
      setDoc(prev);
      return p.slice(0, -1);
    });
  }, []);

  const redo = useCallback(() => {
    setFuture((f) => {
      if (!f.length) return f;
      const next = f[0];
      setPast((p) => [...p, docRef.current]);
      setDoc(next);
      return f.slice(1);
    });
  }, []);

  const saveDraft = useCallback(async () => {
    setSaving(true);
    try {
      const r = await fetch("/api/admin/page-builder", {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draft: docRef.current }),
      });
      const d = await r.json().catch(() => null);
      if (d?.ok) { setLastSavedJson(JSON.stringify(docRef.current)); showNotice("پیش‌نویس ذخیره شد."); }
      else showNotice("ذخیره پیش‌نویس ناموفق بود.");
    } finally { setSaving(false); }
  }, [showNotice]);

  // Autosave draft (debounced).
  useEffect(() => {
    if (!dirty) return;
    const t = setTimeout(() => void saveDraft(), 1500);
    return () => clearTimeout(t);
  }, [dirty, doc, saveDraft]);

  const publish = async () => {
    setPublishing(true);
    try {
      // Persist draft first so publish never uses stale data.
      await saveDraft();
      const r = await fetch("/api/admin/page-builder/publish", { method: "POST" });
      const d = await r.json().catch(() => null);
      if (d?.ok) { setPublishedAt(d.publishedAt ?? new Date().toISOString()); showNotice("صفحه منتشر شد و روی سایت فعال است."); }
      else showNotice("انتشار ناموفق بود.");
    } finally { setPublishing(false); }
  };

  // Keyboard shortcuts.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT") return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") { e.preventDefault(); void saveDraft(); }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") { e.preventDefault(); e.shiftKey ? redo() : undo(); }
      if (e.key === "Delete" || e.key === "Backspace") {
        if (selection?.kind === "widget") commit(removeWidget(docRef.current, selection.id));
        else if (selection?.kind === "section") commit(removeSection(docRef.current, selection.id));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [saveDraft, undo, redo, selection, commit]);

  const selectedWidget: WidgetNode | null = selection?.kind === "widget" ? locateWidget(doc, selection.id)?.widget ?? null : null;
  const selectedSection: SectionNode | null = selection?.kind === "section" ? doc.sections.find((s) => s.id === selection.id) ?? null : null;

  // ─── Drop handling ───
  const dropSectionAt = (payload: DragPayload, index: number) => {
    if (payload.source === "panel" && payload.type === "section") commit(addSection(doc, index));
    else if (payload.source === "section" && payload.id !== doc.sections[index]?.id) commit(moveSection(doc, payload.id, index));
  };

  const dropWidgetAt = (payload: DragPayload, sectionId: string, col: number, index: number) => {
    if (payload.source === "panel") {
      if (payload.type === "section") { const s = doc.sections.findIndex((x) => x.id === sectionId); commit(addSection(doc, s + 1)); }
      else commit(addWidget(doc, sectionId, col, index, payload.type));
    } else if (payload.source === "widget") {
      commit(moveWidget(doc, payload.id, sectionId, col, index));
    }
  };

  const addFromPanel = (type: string) => {
    if (type === "section") { commit(addSection(doc, doc.sections.length)); return; }
    const target = selectedWidget
      ? locateWidget(doc, selectedWidget.id)
      : selectedSection
        ? { section: selectedSection, colIndex: 0, index: selectedSection.columns[0]?.length ?? 0 }
        : null;
    if (target) {
      const next = addWidget(doc, target.section.id, target.colIndex, target.index, type);
      const colWidgets = next.sections.find((s) => s.id === target.section.id)?.columns[target.colIndex] ?? [];
      if (colWidgets.length) setSelection({ kind: "widget", id: colWidgets[colWidgets.length - 1].id });
      commit(next);
    } else {
      const next = addSection(doc, doc.sections.length);
      const section = next.sections[next.sections.length - 1];
      commit(addWidget(next, section.id, 0, 0, type));
    }
  };

  const deviceWidth = device === "desktop" ? "100%" : device === "tablet" ? "820px" : "390px";

  return (
    <div className="flex min-h-[calc(100vh-140px)] flex-col gap-3">
      {/* ─── Toolbar ─── */}
      <div className="sticky top-0 z-30 flex flex-wrap items-center gap-2 rounded-2xl border border-base-300 bg-base-100/95 px-3 py-2 shadow-sm backdrop-blur">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-content"><Icon name="Layout" size={16} /></span>
          <div className="leading-tight">
            <div className="text-sm font-extrabold">صفحه‌ساز صفحه اصلی</div>
            <div className="text-[10px] text-base-content/60">{dirty ? "تغییرات ذخیره‌نشده" : "پیش‌نویس ذخیره شده"}{publishedAt ? ` • آخرین انتشار: ${new Date(publishedAt).toLocaleString("fa-IR")}` : ""}</div>
          </div>
        </div>
        <div className="mx-auto flex items-center gap-1 rounded-full border border-base-300 bg-base-200/60 p-1">
          <button onClick={undo} disabled={!past.length} className="btn btn-circle btn-xs" title="بازگشت (Ctrl+Z)"><Icon name="ArrowRight2" size={14} /></button>
          <button onClick={redo} disabled={!future.length} className="btn btn-circle btn-xs" title="جلو (Ctrl+Shift+Z)"><Icon name="ArrowLeft2" size={14} /></button>
        </div>
        <div className="flex items-center gap-1 rounded-full border border-base-300 bg-base-200/60 p-1">
          {([["desktop", "Desktop"], ["tablet", "Tablet"], ["mobile", "Mobile"]] as const).map(([d, label]) => (
            <button key={d} onClick={() => setDevice(d)} className={`rounded-full px-3 py-1 text-[11px] font-bold ${device === d ? "bg-primary text-primary-content" : "text-base-content/70"}`}>{label}</button>
          ))}
        </div>
        <a href="/" target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">مشاهده سایت</a>
        <button onClick={() => void saveDraft()} disabled={saving || !dirty} className="btn btn-outline btn-sm">{saving ? "در حال ذخیره…" : "ذخیره پیش‌نویس"}</button>
        <button onClick={() => void publish()} disabled={publishing} className="btn btn-primary btn-sm">{publishing ? "در حال انتشار…" : "انتشار"}</button>
        {notice ? <span className="text-xs font-bold text-success">{notice}</span> : null}
      </div>

      <div className="flex flex-1 flex-col gap-3 lg:flex-row">
        {/* ─── Elements panel (right in RTL) ─── */}
        <aside className="w-full shrink-0 rounded-2xl border border-base-300 bg-base-100 p-3 lg:w-64">
          <div className="mb-2 flex items-center gap-2 text-sm font-extrabold"><Icon name="AddSquare" size={16} /> المان‌ها</div>
          <p className="mb-3 text-[11px] leading-5 text-base-content/60">المان را به بوم بکشید یا روی آن کلیک کنید تا اضافه شود.</p>
          <div className="space-y-1">
            {CATEGORIES.map((cat) => {
              const items = WIDGETS.filter((w) => w.category === cat.key);
              const open = openCategory === cat.key;
              return (
                <div key={cat.key}>
                  <button onClick={() => setOpenCategory(open ? "" : cat.key)} className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-xs font-bold text-base-content/80 hover:bg-base-200">
                    {cat.label}<span className={open ? "rotate-45 transition" : "transition"}>+</span>
                  </button>
                  {open ? (
                    <div className="grid grid-cols-2 gap-1.5 px-1 pb-1">
                      {items.map((w) => (
                        <button
                          key={w.type}
                          draggable
                          onDragStart={(e) => { setPayload(e, { source: "panel", type: w.type }); setDragging(true); }}
                          onDragEnd={() => { setDragging(false); setIndicator(null); }}
                          onClick={() => addFromPanel(w.type)}
                          title={w.description}
                          className="flex flex-col items-center gap-1.5 rounded-xl border border-base-300 bg-base-100 px-2 py-3 text-center transition hover:border-primary/40 hover:bg-primary/5"
                        >
                          <Icon name={w.icon as never} size={20} className="text-primary" />
                          <span className="text-[10px] font-bold leading-4 text-base-content/80">{w.label}</span>
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
          <button onClick={() => addFromPanel("section")} className="btn btn-outline btn-block btn-sm mt-3">+ بخش جدید در انتها</button>
        </aside>

        {/* ─── Canvas ─── */}
        <main
          className={`min-w-0 flex-1 rounded-2xl border bg-base-200/60 p-4 transition lg:p-6 ${dragging ? "border-primary/60 border-dashed" : "border-base-300"}`}
          onClick={(e) => { if ((e.target as HTMLElement).closest("[data-canvas]")) setSelection(null); }}
        >
          <div data-canvas className="mx-auto transition-all" style={{ maxWidth: deviceWidth }}>
            {doc.sections.map((section, si) => (
              <div key={section.id} className="relative">
                <SectionGap index={si} active={indicator?.kind === "section" && indicator.index === si} dragging={dragging}
                  onOver={() => setIndicator({ kind: "section", index: si })}
                  onDrop={(e) => { const p = readPayload(e); if (p) dropSectionAt(p, si); setIndicator(null); setDragging(false); }} />
                <SectionView
                  section={section}
                  selected={selection?.id === section.id && selection.kind === "section"}
                  onSelect={() => setSelection({ kind: "section", id: section.id })}
                  onSelectWidget={(id) => setSelection({ kind: "widget", id })}
                  selectedWidgetId={selectedWidget?.id}
                  indicator={indicator}
                  dragging={dragging}
                  previewData={previewData}
                  onDropWidget={dropWidgetAt}
                  onOverColumn={(col, index) => setIndicator({ kind: "column", sectionId: section.id, col, index })}
                  onClearIndicator={() => setIndicator(null)}
                />
              </div>
            ))}
            <SectionGap index={doc.sections.length} active={indicator?.kind === "section" && indicator.index === doc.sections.length} dragging={dragging}
              onOver={() => setIndicator({ kind: "section", index: doc.sections.length })}
              onDrop={(e) => { const p = readPayload(e); if (p) dropSectionAt(p, doc.sections.length); setIndicator(null); setDragging(false); }} />
            {doc.sections.length === 0 ? (
              <div
                className="rounded-2xl border-2 border-dashed border-base-300 bg-base-100 p-14 text-center text-sm text-base-content/60"
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDrop={(e) => { e.preventDefault(); const p = readPayload(e); if (p?.source === "panel" && p.type !== "section") { const next = addSection(doc, 0); commit(addWidget(next, next.sections[0].id, 0, 0, p.type)); } setDragging(false); }}
              >
                صفحه خالی است — یک المان را از پنل بکشید و رها کنید.
              </div>
            ) : null}
          </div>
        </main>

        {/* ─── Inspector (left in RTL) ─── */}
        <aside className="w-full shrink-0 rounded-2xl border border-base-300 bg-base-100 p-3 lg:w-80">
          {selectedWidget ? (
            <WidgetInspector
              widget={selectedWidget}
              onChangeProps={(key, value) => edit(patchWidgetProps(doc, selectedWidget.id, key, value))}
              onChangeStyle={(key, value) => edit(patchWidgetStyle(doc, selectedWidget.id, key, value))}
              onToggleHidden={() => commit(removeAndToggleWidget(doc, selectedWidget.id))}
              onDuplicate={() => commit(duplicateWidget(doc, selectedWidget.id))}
              onDelete={() => { commit(removeWidget(doc, selectedWidget.id)); setSelection(null); }}
            />
          ) : selectedSection ? (
            <SectionInspector
              section={selectedSection}
              onChangeLayout={(key, value) => edit(patchSectionLayout(doc, selectedSection.id, key, value))}
              onChangeColumns={(columns) => commit(setColumnLayout(doc, selectedSection.id, columns))}
              onToggleHidden={() => commit(updateSection(doc, selectedSection.id, { hidden: !selectedSection.hidden }))}
              onDuplicate={() => commit(duplicateSection(doc, selectedSection.id))}
              onDelete={() => { commit(removeSection(doc, selectedSection.id)); setSelection(null); }}
              onMoveUp={() => { const i = doc.sections.findIndex((s) => s.id === selectedSection.id); if (i > 0) commit(moveSection(doc, selectedSection.id, i - 1)); }}
              onMoveDown={() => { const i = doc.sections.findIndex((s) => s.id === selectedSection.id); if (i < doc.sections.length - 1) commit(moveSection(doc, selectedSection.id, i + 1)); }}
            />
          ) : (
            <div className="space-y-3 text-xs leading-6 text-base-content/70">
              <div className="flex items-center gap-2 text-sm font-extrabold text-base-content"><Icon name="Setting2" size={16} /> تنظیمات صفحه</div>
              <p>یک بخش یا ویدجت را از بوم انتخاب کنید تا تنظیمات آن اینجا نمایش داده شود.</p>
              <ul className="list-disc space-y-1 pr-4">
                <li>دراگ المان از پنل به بوم برای افزودن</li>
                <li>دراگ دسته ویدجت برای جابه‌جایی بین ستون‌ها</li>
                <li>Ctrl+Z بازگشت، Ctrl+S ذخیره پیش‌نویس</li>
                <li>انتشار جداگانه است؛ تا زمانی که «انتشار» را نزده‌اید سایت تغییری نمی‌کند.</li>
              </ul>
              <div className="rounded-xl bg-base-200/70 p-3">
                <div className="font-bold text-base-content">بخش‌ها: {doc.sections.length} • ویدجت‌ها: {doc.sections.reduce((n, s) => n + s.columns.flat().length, 0)}</div>
                <div className="mt-1">وضعیت: {dirty ? "تغییرات ذخیره‌نشده" : "ذخیره‌شده"} • آخرین انتشار: {publishedAt ? new Date(publishedAt).toLocaleString("fa-IR") : "—"}</div>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function removeAndToggleWidget(doc: PageDocument, id: string): PageDocument {
  const next = structuredClone(doc);
  const found = locateWidget(next, id);
  if (found) found.widget.hidden = !found.widget.hidden;
  return next;
}

function SectionGap({ index, active, dragging, onOver, onDrop }: { index: number; active: boolean; dragging: boolean; onOver: () => void; onDrop: (e: React.DragEvent) => void }) {
  return (
    <div
      onDragOver={(e) => { e.preventDefault(); onOver(); }}
      onDrop={(e) => { e.preventDefault(); onDrop(e); }}
      className={`flex items-center justify-center transition-all ${active ? "h-10" : dragging ? "h-4" : "h-2"}`}
    >
      {active ? <span className="h-1 w-full rounded bg-primary shadow-[0_0_0_3px_rgba(59,130,246,.25)]" /> : null}
    </div>
  );
}

function SectionView({
  section, selected, onSelect, onSelectWidget, selectedWidgetId, indicator, dragging, previewData, onDropWidget, onOverColumn, onClearIndicator,
}: {
  section: SectionNode;
  selected: boolean;
  onSelect: () => void;
  onSelectWidget: (id: string) => void;
  selectedWidgetId?: string;
  indicator: DropIndicator;
  dragging: boolean;
  previewData: PreviewData | null;
  onDropWidget: (payload: DragPayload, sectionId: string, col: number, index: number) => void;
  onOverColumn: (col: number, index: number) => void;
  onClearIndicator: () => void;
}) {
  return (
    <div
      onClick={(e) => { e.stopPropagation(); onSelect(); }}
      className={`relative rounded-2xl outline outline-2 outline-offset-2 transition ${selected ? "outline-primary" : "outline-transparent hover:outline-primary/40"}`}
      data-section={section.id}
    >
      <div className="absolute -top-2.5 right-3 z-20 flex items-center gap-1 rounded-full bg-base-content px-2 py-0.5 text-[10px] font-bold text-base-100 shadow">
        <Icon name="Layout" size={11} /> بخش • {section.layout.columns.length} ستون
      </div>
      <div className="pointer-events-none absolute inset-0 z-10 rounded-2xl ring-1 ring-base-300/60" />
      <div
        className="rounded-2xl bg-base-100"
        style={{ background: section.layout.background || undefined, opacity: section.hidden ? 0.5 : 1 }}
      >
        <div
          dir={section.layout.direction ?? "rtl"}
          className={`relative grid ${section.layout.container === "full" ? "w-full" : "mx-auto w-full max-w-7xl"} px-4 py-6 sm:px-6 lg:px-8`}
          style={{ gridTemplateColumns: section.layout.columns.map((c) => `${c}fr`).join(" "), gap: section.layout.gap ?? 24 }}
        >
          {section.columns.map((col, ci) => (
            <div
              key={ci}
              className="relative min-h-[72px] rounded-xl border border-dashed border-base-300/80 bg-base-200/40 p-2"
              onDragOver={(e) => { e.preventDefault(); onOverColumn(ci, col.length); }}
              onDrop={(e) => { e.preventDefault(); const p = readPayload(e); if (p) onDropWidget(p, section.id, ci, col.length); onClearIndicator(); }}
            >
              <div className="pointer-events-none absolute -top-2 right-2 z-10 rounded bg-base-300 px-1.5 py-px text-[9px] font-bold text-base-content/70">{section.layout.columns[ci]}%</div>
              {col.map((w, wi) => (
                <div key={w.id} className="relative">
                  <ColumnDropStrip active={indicator?.kind === "column" && indicator.sectionId === section.id && indicator.col === ci && indicator.index === wi} dragging={dragging}
                    onOver={() => onOverColumn(ci, wi)}
                    onDrop={(e) => { e.preventDefault(); const p = readPayload(e); if (p) onDropWidget(p, section.id, ci, wi); onClearIndicator(); }} />
                  <div
                    onClick={(e) => { e.stopPropagation(); onSelectWidget(w.id); }}
                    className={`relative rounded-xl outline outline-2 outline-offset-1 transition ${selectedWidgetId === w.id ? "outline-primary" : "outline-transparent hover:outline-primary/50"} ${w.hidden ? "opacity-40" : ""}`}
                  >
                    <div className="absolute -top-3 right-2 z-20 flex items-center gap-0.5 rounded-full bg-base-content py-0.5 pr-1 pl-2 text-[9px] font-bold text-base-100 shadow">
                      <button
                        draggable
                        onDragStart={(e) => { e.stopPropagation(); setPayload(e, { source: "widget", id: w.id }); }}
                        onDragEnd={() => onClearIndicator()}
                        className="grid h-4 w-4 cursor-grab place-items-center active:cursor-grabbing"
                        title="کشیدن برای جابه‌جایی"
                      >
                        <span className="text-[10px]">⋮⋮</span>
                      </button>
                      {WIDGET_MAP[w.type]?.label ?? w.type}
                    </div>
                    <div className="pointer-events-none [&_a]:pointer-events-none [&_button]:pointer-events-none [&_input]:pointer-events-none [&_select]:pointer-events-none">
                      <WidgetView widget={w} data={previewData} />
                    </div>
                  </div>
                </div>
              ))}
              <ColumnDropStrip active={indicator?.kind === "column" && indicator.sectionId === section.id && indicator.col === ci && indicator.index === col.length} dragging={dragging}
                onOver={() => onOverColumn(ci, col.length)}
                onDrop={(e) => { e.preventDefault(); const p = readPayload(e); if (p) onDropWidget(p, section.id, ci, col.length); onClearIndicator(); }} />
              {col.length === 0 ? <div className="pointer-events-none grid h-16 place-items-center text-[11px] text-base-content/50">اینجا رها کنید</div> : null}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ColumnDropStrip({ active, dragging, onOver, onDrop }: { active: boolean; dragging: boolean; onOver: () => void; onDrop: (e: React.DragEvent) => void }) {
  return (
    <div
      onDragOver={(e) => { e.preventDefault(); onOver(); }}
      onDrop={onDrop}
      className={`flex items-center transition-all ${active ? "h-3" : dragging ? "h-1.5" : "h-0.5"}`}
    >
      {active ? <span className="h-1 w-full rounded bg-primary" /> : null}
    </div>
  );
}

// ─── Inspector components ───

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
          <input type="color" value={typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value) ? value : "#ffffff"} onChange={(e) => onChange(e.target.value)} className="h-9 w-10 cursor-pointer rounded-lg border border-base-300 bg-base-100" />
          <TextInput value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} className="w-full" />
        </div>
      );
    case "image":
      return <TextInput value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} placeholder="https://… یا /uploads/…" className="w-full ltr:dir-ltr" dir="ltr" />;
    default:
      return null;
  }
}

function StyleFields({ widget, onChange }: { widget: WidgetNode; onChange: (key: string, value: unknown) => void }) {
  const s = widget.style;
  const num = (key: keyof WidgetStyle, label: string) => (
    <label className="block">
      <span className="mb-1 block text-[11px] font-bold text-base-content/70">{label}</span>
      <TextInput type="number" value={String(s[key] ?? "")} placeholder="خالی = پیش‌فرض" onChange={(e) => onChange(key, e.target.value === "" ? undefined : Number(e.target.value))} className="w-full" />
    </label>
  );
  return (
    <div className="space-y-3">
      <label className="block">
        <span className="mb-1 block text-[11px] font-bold text-base-content/70">تراز افقی</span>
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
        <span className="mb-1 block text-[11px] font-bold text-base-content/70">پس‌زمینه</span>
        <FieldRow def={{ key: "background", label: "", type: "color" }} value={s.background ?? ""} onChange={(v) => onChange("background", v || "")} />
      </label>
      <label className="block">
        <span className="mb-1 block text-[11px] font-bold text-base-content/70">رنگ متن</span>
        <FieldRow def={{ key: "color", label: "", type: "color" }} value={s.color ?? ""} onChange={(v) => onChange("color", v || "")} />
      </label>
    </div>
  );
}

function WidgetInspector({ widget, onChangeProps, onChangeStyle, onToggleHidden, onDuplicate, onDelete }: {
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
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary/10 text-primary"><Icon name={def?.icon as never ?? "Layout"} size={16} /></span>
        <div className="leading-tight">
          <div className="text-sm font-extrabold">{def?.label ?? widget.type}</div>
          <div className="text-[10px] text-base-content/60">ویدجت انتخاب‌شده</div>
        </div>
      </div>
      <div className="flex gap-1 rounded-full bg-base-200/70 p-1 text-[11px] font-bold">
        {([["content", "محتوا"], ["style", "استایل"], ["advanced", "پیشرفته"]] as const).map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} className={`flex-1 rounded-full py-1 ${tab === key ? "bg-primary text-primary-content" : "text-base-content/70"}`}>{label}</button>
        ))}
      </div>
      {tab === "content" ? (
        <div className="space-y-3">
          {(def?.fields ?? []).map((f) => (
            <label key={f.key} className="block">
              <span className="mb-1 block text-[11px] font-bold text-base-content/70">{f.label}</span>
              <FieldRow def={f} value={widget.props[f.key]} onChange={(v) => onChangeProps(f.key, v)} />
            </label>
          ))}
          {!def?.fields.length ? <p className="text-xs text-base-content/60">این ویدجت فیلد محتوایی ندارد.</p> : null}
        </div>
      ) : tab === "style" ? (
        <StyleFields widget={widget} onChange={onChangeStyle} />
      ) : (
        <div className="space-y-2">
          <button onClick={onToggleHidden} className="btn btn-outline btn-sm btn-block">{widget.hidden ? "نمایش ویدجت" : "مخفی کردن ویدجت"}</button>
          <button onClick={onDuplicate} className="btn btn-outline btn-sm btn-block">تکثیر ویدجت</button>
          <button onClick={onDelete} className="btn btn-error btn-outline btn-sm btn-block">حذف ویدجت</button>
          <p className="text-[11px] leading-5 text-base-content/60">نکته: ویدجت‌های مخفی در پیش‌نمایش و سایت نمایش داده نمی‌شوند.</p>
        </div>
      )}
    </div>
  );
}

function SectionInspector({ section, onChangeLayout, onChangeColumns, onToggleHidden, onDuplicate, onDelete, onMoveUp, onMoveDown }: {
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
      <span className="mb-1 block text-[11px] font-bold text-base-content/70">{label}</span>
      <TextInput type="number" value={String(value ?? "")} placeholder="پیش‌فرض" onChange={(e) => onChangeLayout(key, e.target.value === "" ? undefined : Number(e.target.value))} className="w-full" />
    </label>
  );
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary/10 text-primary"><Icon name="Layout" size={16} /></span>
        <div className="leading-tight"><div className="text-sm font-extrabold">بخش</div><div className="text-[10px] text-base-content/60">{section.columns.length} ستون • {section.columns.flat().length} ویدجت</div></div>
      </div>
      <div>
        <span className="mb-1 block text-[11px] font-bold text-base-content/70">چیدمان ستون‌ها</span>
        <div className="grid grid-cols-2 gap-1.5">
          {COLUMN_PRESETS.map((preset) => (
            <button key={preset.label} onClick={() => onChangeColumns(preset.columns)} className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold ${JSON.stringify(l.columns) === JSON.stringify(preset.columns) ? "border-primary bg-primary/10 text-primary" : "border-base-300 text-base-content/70"}`}>{preset.label}</button>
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
        <span className="mb-1 block text-[11px] font-bold text-base-content/70">رنگ پس‌زمینه</span>
        <FieldRow def={{ key: "background", label: "", type: "color" }} value={l.background ?? ""} onChange={(v) => onChangeLayout("background", v || "")} />
      </label>
      <label className="block">
        <span className="mb-1 block text-[11px] font-bold text-base-content/70">تصویر پس‌زمینه (اختیاری)</span>
        <TextInput value={l.backgroundImage ?? ""} onChange={(e) => onChangeLayout("backgroundImage", e.target.value)} placeholder="https://…" dir="ltr" className="w-full" />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className="mb-1 block text-[11px] font-bold text-base-content/70">ظرف</span>
          <SelectInput value={l.container ?? "boxed"} onChange={(e) => onChangeLayout("container", e.target.value)} className="w-full">
            <option value="boxed">مرکزی (حداکثر عرض)</option><option value="full">تمام عرض</option>
          </SelectInput>
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] font-bold text-base-content/70">جهت</span>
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
