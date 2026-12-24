"use client";

import { memo, useEffect, useRef, type DragEvent, type ReactNode } from "react";
import { Icon, type IconProps } from "@/components/Icon";
import { sectionGrid, WidgetView } from "@/components/page-builder/BlockRenderer";
import { WIDGET_MAP } from "@/lib/page-builder/catalog";
import type { HomeData } from "@/lib/page-builder/home-data";
import type { SectionNode, WidgetNode } from "@/lib/page-builder/types";

export type DragPayload =
  | { source: "panel"; type: string }
  | { source: "widget"; id: string }
  | { source: "section"; id: string };

export type DropTarget =
  | { kind: "section"; index: number }
  | { kind: "column"; sectionId: string; col: number; index: number };

export type Selection = { kind: "section" | "widget"; id: string };

/** Stable callbacks, so memoised sections only re-render for their own data. */
export type CanvasActions = {
  select: (selection: Selection | null) => void;
  hover: (target: DropTarget | null) => void;
  drop: (payload: DragPayload, target: DropTarget) => void;
  dragging: (active: boolean) => void;
  duplicate: (selection: Selection) => void;
  remove: (selection: Selection) => void;
};

const MIME = "application/x-page-builder";

export function setPayload(e: DragEvent, payload: DragPayload) {
  e.dataTransfer.setData(MIME, JSON.stringify(payload));
  e.dataTransfer.effectAllowed = payload.source === "panel" ? "copy" : "move";
}

function readPayload(e: DragEvent): DragPayload | null {
  try {
    return JSON.parse(e.dataTransfer.getData(MIME)) as DragPayload;
  } catch {
    return null;
  }
}

function dropZone(target: DropTarget, actions: CanvasActions) {
  return {
    onDragOver: (e: DragEvent) => { e.preventDefault(); e.stopPropagation(); actions.hover(target); },
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const payload = readPayload(e);
      if (payload) actions.drop(payload, target);
      actions.hover(null);
      actions.dragging(false);
    },
  };
}

/** Selection chip: name, drag handle, duplicate and delete. */
function Chip({ label, selection, actions, className }: { label: string; selection: Selection; actions: CanvasActions; className: string }) {
  const ref = useRef<HTMLDivElement>(null);
  // Brings an element that was just added or moved into view; no-op when it is visible.
  useEffect(() => ref.current?.scrollIntoView({ block: "nearest" }), []);
  const button = (icon: IconProps["name"], title: string, run: () => void): ReactNode => (
    <button type="button" title={title} aria-label={title} onClick={(e) => { e.stopPropagation(); run(); }} className="grid size-7 place-items-center rounded-selector hover:bg-white/20">
      <Icon name={icon} size={16} />
    </button>
  );
  return (
    <div ref={ref} className={`absolute top-1 z-20 flex items-center gap-0.5 rounded-field bg-primary px-1 text-sm text-primary-content shadow-lg ${className}`}>
      {/* The drop gaps open one tick later: Chrome cancels a drag whose source moves during dragstart. */}
      <span
        draggable title="برای جابه‌جایی بکشید"
        onDragStart={(e) => { e.stopPropagation(); setPayload(e, { source: selection.kind, id: selection.id }); setTimeout(() => actions.dragging(true)); }}
        onDragEnd={() => { actions.dragging(false); actions.hover(null); }}
        className="flex h-8 cursor-grab items-center gap-1.5 px-1.5 active:cursor-grabbing"
      >
        <Icon name="Move" size={16} />{label}
      </span>
      {button("Copy", "تکثیر", () => actions.duplicate(selection))}
      {button("Trash", "حذف", () => actions.remove(selection))}
    </div>
  );
}

/** Line that shows where the dragged element will land. */
const DropLine = () => <div className="pointer-events-none my-1 h-1 rounded-full bg-primary" />;

export function SectionGap({ index, active, dragging, actions }: { index: number; active: boolean; dragging: boolean; actions: CanvasActions }) {
  return (
    <div {...dropZone({ kind: "section", index }, actions)} className={`relative z-10 grid place-items-center transition-[height] ${dragging ? "h-10" : "h-0"}`}>
      {dragging ? <span className={`h-1 w-full rounded-full ${active ? "bg-primary" : "bg-primary/20"}`} /> : null}
    </div>
  );
}

export const CanvasSection = memo(function CanvasSection({ section, selectedId, target, dragging, data, actions }: {
  section: SectionNode;
  /** Set only when this section or one of its widgets is selected. */
  selectedId: string | null;
  /** Set only while something is dragged over this section. */
  target: { col: number; index: number } | null;
  dragging: boolean;
  data: HomeData;
  actions: CanvasActions;
}) {
  const grid = sectionGrid(section.layout);
  const selected = selectedId === section.id;
  return (
    <section
      onClick={(e) => { e.stopPropagation(); actions.select({ kind: "section", id: section.id }); }}
      className={`relative cursor-pointer outline-2 -outline-offset-2 ${selected ? "outline-primary" : "outline-transparent hover:outline-primary/40"} ${section.hidden ? "opacity-40" : ""}`}
    >
      {selected ? <Chip label={`بخش${section.hidden ? " (مخفی)" : ""}`} selection={{ kind: "section", id: section.id }} actions={actions} className="right-1" /> : null}
      <div dir={section.layout.direction ?? "rtl"} className={grid.className} style={grid.style}>
        {section.columns.map((widgets, col) => (
          <div
            key={col}
            {...dropZone({ kind: "column", sectionId: section.id, col, index: widgets.length }, actions)}
            className={`min-w-0 space-y-4 rounded-field ${dragging || widgets.length === 0 ? "min-h-24 outline-1 outline-dashed outline-base-content/25" : ""}`}
          >
            {widgets.map((widget, index) => (
              <div key={widget.id} {...dropZone({ kind: "column", sectionId: section.id, col, index }, actions)}>
                {target?.col === col && target.index === index ? <DropLine /> : null}
                <CanvasWidget widget={widget} selected={selectedId === widget.id} data={data} actions={actions} />
              </div>
            ))}
            {target?.col === col && target.index === widgets.length ? <DropLine /> : null}
            {widgets.length === 0 ? <p className="grid min-h-24 place-items-center text-sm text-base-content/65">المان را اینجا رها کنید</p> : null}
          </div>
        ))}
      </div>
    </section>
  );
});

const CanvasWidget = memo(function CanvasWidget({ widget, selected, data, actions }: { widget: WidgetNode; selected: boolean; data: HomeData; actions: CanvasActions }) {
  return (
    <div
      onClick={(e) => { e.stopPropagation(); actions.select({ kind: "widget", id: widget.id }); }}
      className={`relative rounded-field outline-2 outline-offset-4 ${selected ? "outline-primary" : "outline-transparent hover:outline-primary/50"} ${widget.hidden ? "opacity-40" : ""}`}
    >
      {selected ? <Chip label={WIDGET_MAP[widget.type]?.label ?? widget.type} selection={{ kind: "widget", id: widget.id }} actions={actions} className="left-1" /> : null}
      {/* Links and fields inside the preview must not react to the editor's clicks. */}
      <div inert className="pointer-events-none"><WidgetView widget={widget} data={data} preview /></div>
    </div>
  );
});
