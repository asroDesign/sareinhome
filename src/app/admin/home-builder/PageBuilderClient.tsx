"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Icon, type IconProps } from "@/components/Icon";
import { CATEGORIES, WIDGETS } from "@/lib/page-builder/catalog";
import {
  addSection, addWidget, duplicateSection, duplicateWidget, locateWidget, moveSection, moveWidget, patchSectionLayout,
  patchWidgetProps, patchWidgetStyle, removeSection, removeWidget, setColumnLayout, updateSection, updateWidget,
} from "@/lib/page-builder/doc";
import type { HomeData } from "@/lib/page-builder/home-data";
import type { PageDocument } from "@/lib/page-builder/types";
import { CanvasSection, SectionGap, setPayload, type CanvasActions, type DropTarget, type Selection } from "./Canvas";
import { CanvasFrame } from "./CanvasFrame";
import { SectionInspector, WidgetInspector } from "./Inspectors";
import { useHistory } from "./useHistory";

const DEVICES = [
  { key: "desktop", label: "دسکتاپ", icon: "Desktop", width: 1280 },
  { key: "tablet", label: "تبلت", icon: "Tablet", width: 820 },
  { key: "mobile", label: "موبایل", icon: "Smartphone", width: 390 },
] as const;

const NO_DATA: HomeData = { featured: { items: [] }, latest: { items: [] }, cats: [], stats: { properties: 0, verified: 0, featured: 0, agencies: 0 }, faqRows: [], blogRows: [] };

const sameTarget = (a: DropTarget | null, b: DropTarget | null) =>
  a === b || (a?.kind === "section" && b?.kind === "section" && a.index === b.index)
  || (a?.kind === "column" && b?.kind === "column" && a.sectionId === b.sectionId && a.col === b.col && a.index === b.index);

export default function PageBuilderClient({ initialDraft, initialPublishedAt }: { initialDraft: PageDocument; initialPublishedAt: string | null }) {
  const { doc, docRef, commit, undo, redo, canUndo, canRedo } = useHistory(initialDraft);
  const [savedDoc, setSavedDoc] = useState(initialDraft);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [panel, setPanel] = useState<"add" | "settings">("add");
  const [device, setDevice] = useState<(typeof DEVICES)[number]["key"]>("desktop");
  const [fullscreen, setFullscreen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [target, setTarget] = useState<DropTarget | null>(null);
  const [data, setData] = useState<HomeData | null>(null);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishedAt, setPublishedAt] = useState(initialPublishedAt);
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null);
  const saveQueue = useRef<Promise<boolean>>(Promise.resolve(true));

  // Untouched documents keep their identity, so a reference check is enough.
  const dirty = doc !== savedDoc;

  useEffect(() => {
    fetch("/api/admin/page-builder/preview-data")
      .then((r) => r.json())
      .then((d) => setData(d?.ok ? d.data : NO_DATA))
      .catch(() => setData(NO_DATA));
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  /** Saves run one after another, so an older draft can never overwrite a newer one. */
  const save = useCallback((announce: boolean) => {
    const run = async () => {
      const snapshot = docRef.current;
      setSaving(true);
      try {
        const res = await fetch("/api/admin/page-builder", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ draft: snapshot }) });
        const ok = res.ok && Boolean((await res.json())?.ok);
        if (ok) setSavedDoc(snapshot);
        if (!ok || announce) setNotice(ok ? { text: "پیش‌نویس ذخیره شد.", ok } : { text: "ذخیره پیش‌نویس ناموفق بود.", ok });
        return ok;
      } catch {
        setNotice({ text: "ارتباط برقرار نشد؛ پیش‌نویس ذخیره نشد.", ok: false });
        return false;
      } finally {
        setSaving(false);
      }
    };
    saveQueue.current = saveQueue.current.then(run);
    return saveQueue.current;
  }, [docRef]);

  useEffect(() => {
    if (!dirty) return;
    const timer = setTimeout(() => void save(false), 1500);
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => { clearTimeout(timer); window.removeEventListener("beforeunload", warn); };
  }, [dirty, doc, save]);

  const publish = async () => {
    setPublishing(true);
    try {
      // Never publish an older draft than the one on screen.
      if (!(await save(false))) return;
      const d = await fetch("/api/admin/page-builder/publish", { method: "POST" }).then((r) => r.json());
      if (d?.ok) setPublishedAt(d.publishedAt ?? new Date().toISOString());
      setNotice(d?.ok ? { text: "صفحه منتشر شد و روی سایت فعال است.", ok: true } : { text: d?.error ?? "انتشار ناموفق بود.", ok: false });
    } catch {
      setNotice({ text: "ارتباط برقرار نشد؛ صفحه منتشر نشد.", ok: false });
    } finally {
      setPublishing(false);
    }
  };

  const select = useCallback((next: Selection | null) => {
    setSelection(next);
    if (next) setPanel("settings");
  }, []);

  const remove = useCallback((s: Selection) => {
    commit((d) => (s.kind === "widget" ? removeWidget(d, s.id) : removeSection(d, s.id)));
    setSelection(null);
    setPanel("add");
  }, [commit]);

  const actions = useMemo<CanvasActions>(() => ({
    select, remove,
    dragging: setDragging,
    hover: (next) => setTarget((current) => (sameTarget(current, next) ? current : next)),
    duplicate: (s) => commit((d) => (s.kind === "widget" ? duplicateWidget(d, s.id) : duplicateSection(d, s.id))),
    drop: (payload, to) => commit((d) => {
      if (to.kind === "section") {
        if (payload.source === "section") return moveSection(d, payload.id, to.index);
        const next = addSection(d, to.index);
        if (payload.source === "panel" && payload.type === "section") return next;
        const fresh = next.sections[to.index].id;
        return payload.source === "widget" ? moveWidget(next, payload.id, fresh, 0, 0) : addWidget(next, fresh, 0, 0, payload.type);
      }
      if (payload.source === "widget") return moveWidget(d, payload.id, to.sectionId, to.col, to.index);
      const after = d.sections.findIndex((s) => s.id === to.sectionId) + 1;
      if (payload.source === "section") return moveSection(d, payload.id, after);
      return payload.type === "section" ? addSection(d, after) : addWidget(d, to.sectionId, to.col, to.index, payload.type);
    }),
  }), [commit, remove, select]);

  /** Click-to-add: next to the selection, or in a new section at the end. */
  const addFromPanel = (type: string) => {
    const current = docRef.current;
    let next: PageDocument;
    let at = { sectionId: "", col: 0, index: 0 };
    if (type === "section") {
      next = addSection(current, current.sections.length);
      select({ kind: "section", id: next.sections[next.sections.length - 1].id });
    } else {
      next = current;
      const found = selection?.kind === "widget" ? locateWidget(current, selection.id) : null;
      const section = selection?.kind === "section" ? current.sections.find((s) => s.id === selection.id) : null;
      if (found) at = { sectionId: found.section.id, col: found.colIndex, index: found.index + 1 };
      else if (section) at = { sectionId: section.id, col: 0, index: section.columns[0].length };
      else {
        next = addSection(current, current.sections.length);
        at.sectionId = next.sections[next.sections.length - 1].id;
      }
      next = addWidget(next, at.sectionId, at.col, at.index, type);
      const added = next.sections.find((s) => s.id === at.sectionId)?.columns[at.col][at.index];
      if (added) select({ kind: "widget", id: added.id });
    }
    commit(() => next);
  };

  const onKeyDown = useCallback((e: KeyboardEvent) => {
    const command = e.metaKey || e.ctrlKey;
    const key = e.key.toLowerCase();
    if (command && key === "s") { e.preventDefault(); void save(true); return; }
    if ((e.target as HTMLElement | null)?.closest?.("input, textarea, select, [contenteditable]")) return;
    if (command && key === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
    else if (command && key === "y") { e.preventDefault(); redo(); }
    else if (e.key === "Escape") setSelection(null);
    else if ((e.key === "Delete" || e.key === "Backspace") && selection) { e.preventDefault(); remove(selection); }
  }, [save, undo, redo, selection, remove]);

  const widget = selection?.kind === "widget" ? locateWidget(doc, selection.id)?.widget : undefined;
  const section = selection?.kind === "section" ? doc.sections.find((s) => s.id === selection.id) : undefined;
  const sectionIndex = section ? doc.sections.indexOf(section) : -1;
  const width = DEVICES.find((d) => d.key === device)!.width;

  return (
    <div className={fullscreen ? "fixed inset-0 z-50 flex flex-col gap-3 bg-base-200 p-3" : "flex flex-col gap-4 lg:h-[calc(100dvh-8.5rem)]"}>
      {/* Toolbar */}
      <div className="card shrink-0 flex-row flex-wrap items-center gap-x-4 gap-y-2 bg-base-100 px-4 py-3">
        <div className="me-auto min-w-0">
          <h1 className="ds-title text-base-content">صفحه‌ساز صفحه اصلی</h1>
          <p className="ds-small text-base-content/70" role="status">
            {saving ? "در حال ذخیره پیش‌نویس…" : dirty ? "تغییرات ذخیره‌نشده" : "پیش‌نویس ذخیره شده"}
            {publishedAt ? <span suppressHydrationWarning> • آخرین انتشار {new Date(publishedAt).toLocaleString("fa-IR", { dateStyle: "short", timeStyle: "short" })}</span> : null}
          </p>
        </div>
        <div className="flex gap-1">
          <ToolButton icon="Undo" label="بازگشت (Ctrl+Z)" onClick={undo} disabled={!canUndo} />
          <ToolButton icon="Redo" label="انجام دوباره (Ctrl+Shift+Z)" onClick={redo} disabled={!canRedo} />
        </div>
        <div className="flex gap-1" role="group" aria-label="اندازه پیش‌نمایش">
          {DEVICES.map((d) => <ToolButton key={d.key} icon={d.icon} label={d.label} active={device === d.key} onClick={() => setDevice(d.key)} />)}
          <ToolButton icon="Fullscreen" label={fullscreen ? "خروج از تمام‌صفحه" : "ویرایش تمام‌صفحه"} active={fullscreen} onClick={() => setFullscreen((v) => !v)} />
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/" target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">مشاهده سایت</a>
          <button type="button" onClick={() => void save(true)} disabled={saving || !dirty} className="btn btn-primary btn-soft btn-sm">ذخیره پیش‌نویس</button>
          <button type="button" onClick={() => void publish()} disabled={publishing} className="btn btn-primary btn-sm">{publishing ? "در حال انتشار…" : "انتشار"}</button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-4 lg:flex-row">
        {/* One side panel for elements and settings leaves the width to the canvas. */}
        <aside className="card order-2 min-h-0 w-full shrink-0 bg-base-100 lg:order-1 lg:w-72">
          <div role="tablist" aria-label="پنل صفحه‌ساز" className="grid shrink-0 grid-cols-2 gap-1 p-3">
            {([["add", "المان‌ها"], ["settings", "تنظیمات"]] as const).map(([key, label]) => (
              <button key={key} type="button" role="tab" aria-selected={panel === key} onClick={() => setPanel(key)} className={`btn btn-sm ${panel === key ? "btn-primary" : "btn-ghost"}`}>{label}</button>
            ))}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4" key={panel === "add" ? "add" : selection?.id ?? "none"}>
            {panel === "add" ? (
              <>
                <p className="mb-4 ds-small text-base-content/70">المان را روی بوم بکشید، یا کلیک کنید تا کنار بخش انتخاب‌شده اضافه شود.</p>
                <div className="space-y-5">
                  {CATEGORIES.map((category) => (
                    <section key={category.key}>
                      <h2 className="mb-2 ds-small font-medium text-base-content">{category.label}</h2>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2">
                        {WIDGETS.filter((w) => w.category === category.key).map((w) => (
                          <button
                            key={w.type} type="button" draggable title={w.description}
                            onDragStart={(e) => { setPayload(e, { source: "panel", type: w.type }); setDragging(true); }}
                            onDragEnd={() => { setDragging(false); setTarget(null); }}
                            onClick={() => addFromPanel(w.type)}
                            className="flex cursor-grab flex-col items-center gap-2 rounded-field border border-base-300 px-1 py-3 text-center text-xs text-base-content/85 transition-colors hover:border-primary hover:bg-primary/8 hover:text-primary"
                          >
                            <Icon name={w.icon as IconProps["name"]} size={24} className="text-primary" />{w.label}
                          </button>
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              </>
            ) : widget ? (
              <WidgetInspector
                widget={widget}
                onChangeProps={(key, value) => commit((d) => patchWidgetProps(d, widget.id, key, value), `${widget.id}.${key}`)}
                onChangeStyle={(key, value) => commit((d) => patchWidgetStyle(d, widget.id, key, value), `${widget.id}.style.${key}`)}
                onToggleHidden={() => commit((d) => updateWidget(d, widget.id, (w) => ({ ...w, hidden: !w.hidden })))}
                onDuplicate={() => actions.duplicate({ kind: "widget", id: widget.id })}
                onDelete={() => remove({ kind: "widget", id: widget.id })}
              />
            ) : section ? (
              <SectionInspector
                section={section}
                onChangeLayout={(key, value) => commit((d) => patchSectionLayout(d, section.id, key, value), `${section.id}.${key}`)}
                onChangeColumns={(columns) => commit((d) => setColumnLayout(d, section.id, columns))}
                onToggleHidden={() => commit((d) => updateSection(d, section.id, { hidden: !section.hidden }))}
                onDuplicate={() => actions.duplicate({ kind: "section", id: section.id })}
                onDelete={() => remove({ kind: "section", id: section.id })}
                onMoveUp={() => { if (sectionIndex > 0) commit((d) => moveSection(d, section.id, sectionIndex - 1)); }}
                onMoveDown={() => { if (sectionIndex < doc.sections.length - 1) commit((d) => moveSection(d, section.id, sectionIndex + 2)); }}
              />
            ) : (
              <div className="space-y-3 pt-2 ds-body text-base-content/80">
                <p>برای ویرایش، یک بخش یا المان را روی بوم انتخاب کنید.</p>
                <ul className="list-disc space-y-1.5 ps-5 ds-small">
                  <li>دستگیره کنار نام المان، آن را جابه‌جا می‌کند.</li>
                  <li>پیش‌نویس خودکار ذخیره می‌شود؛ سایت فقط با «انتشار» تغییر می‌کند.</li>
                  <li>کلید Delete المان انتخاب‌شده را حذف می‌کند.</li>
                </ul>
              </div>
            )}
          </div>
        </aside>

        <div className="card order-1 h-[70dvh] min-w-0 overflow-hidden bg-base-100 lg:order-2 lg:h-auto lg:flex-1">
          <CanvasFrame width={width} onKeyDown={onKeyDown}>
            <div className="min-h-screen pb-10" onClick={() => setSelection(null)}>
              {data ? doc.sections.map((s, i) => (
                <div key={s.id}>
                  <SectionGap index={i} active={target?.kind === "section" && target.index === i} dragging={dragging} actions={actions} />
                  <CanvasSection
                    section={s} data={data} dragging={dragging} actions={actions}
                    selectedId={selection && (selection.id === s.id || s.columns.some((c) => c.some((w) => w.id === selection.id))) ? selection.id : null}
                    target={target?.kind === "column" && target.sectionId === s.id ? target : null}
                  />
                </div>
              )) : <div className="skeleton m-6 h-screen" />}
              <SectionGap index={doc.sections.length} active={target?.kind === "section" && target.index === doc.sections.length} dragging={dragging} actions={actions} />
              {doc.sections.length === 0 && !dragging ? <p className="m-6 rounded-box border-2 border-dashed border-base-content/25 p-14 text-center text-base-content/70">صفحه خالی است؛ یک المان را از پنل به اینجا بکشید.</p> : null}
            </div>
          </CanvasFrame>
        </div>
      </div>

      {notice ? <div className="toast toast-center z-60"><div role="status" className={`alert ${notice.ok ? "alert-success" : "alert-error"}`}>{notice.text}</div></div> : null}
    </div>
  );
}

function ToolButton({ icon, label, active, disabled, onClick }: { icon: IconProps["name"]; label: string; active?: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" title={label} aria-label={label} aria-pressed={active} disabled={disabled} onClick={onClick} className={`btn btn-sm btn-square ${active ? "btn-primary btn-soft" : "btn-ghost"}`}>
      <Icon name={icon} size={20} />
    </button>
  );
}
