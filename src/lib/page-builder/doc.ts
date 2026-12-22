import { createSection, createWidget, uid, type PageDocument, type SectionNode, type WidgetNode } from "./types";
import { WIDGET_MAP } from "./catalog";
import { sanitizeCustomHtml } from "@/lib/rich-html";

/**
 * Sanitize every custom-HTML widget in a document before persisting it, so
 * raw HTML stored in the draft/published doc can never become stored XSS.
 * Returns a new document; the input is left untouched.
 */
export function sanitizePageDocument(doc: PageDocument): PageDocument {
  const next = structuredClone(doc);
  for (const section of next.sections) {
    for (const column of section.columns) {
      for (const widget of column) {
        if (widget.type === "html" && typeof widget.props.html === "string") {
          widget.props.html = sanitizeCustomHtml(widget.props.html);
        }
      }
    }
  }
  return next;
}

/** Locate a widget by id across all sections/columns. Returns live references. */
export function locateWidget(doc: PageDocument, id: string): { section: SectionNode; colIndex: number; index: number; widget: WidgetNode } | null {
  for (const section of doc.sections) {
    for (let c = 0; c < section.columns.length; c++) {
      const index = section.columns[c].findIndex((w) => w.id === id);
      if (index >= 0) return { section, colIndex: c, index, widget: section.columns[c][index] };
    }
  }
  return null;
}

export function findSection(doc: PageDocument, id: string): SectionNode | null {
  return doc.sections.find((s) => s.id === id) ?? null;
}

export function addSection(doc: PageDocument, atIndex: number, columns: number[] = [100]): PageDocument {
  const next = structuredClone(doc);
  next.sections.splice(Math.min(atIndex, next.sections.length), 0, createSection(columns));
  return next;
}

export function addWidget(doc: PageDocument, sectionId: string, colIndex: number, atIndex: number, type: string): PageDocument {
  const next = structuredClone(doc);
  const section = findSection(next, sectionId);
  if (!section) return doc;
  const def = WIDGET_MAP[type];
  const widget = createWidget(type, def?.defaults ?? {});
  section.columns[colIndex]?.splice(atIndex, 0, widget);
  return next;
}

export function updateWidget(doc: PageDocument, id: string, patch: Partial<WidgetNode>): PageDocument {
  const next = structuredClone(doc);
  const found = locateWidget(next, id);
  if (!found) return doc;
  Object.assign(found.widget, patch);
  return next;
}

export function updateSection(doc: PageDocument, id: string, patch: Partial<SectionNode>): PageDocument {
  const next = structuredClone(doc);
  const section = findSection(next, id);
  if (!section) return doc;
  Object.assign(section, patch);
  return next;
}

export function removeWidget(doc: PageDocument, id: string): PageDocument {
  const next = structuredClone(doc);
  const found = locateWidget(next, id);
  if (!found) return doc;
  found.section.columns[found.colIndex].splice(found.index, 1);
  return next;
}

export function removeSection(doc: PageDocument, id: string): PageDocument {
  const next = structuredClone(doc);
  next.sections = next.sections.filter((s) => s.id !== id);
  return next;
}

export function moveWidget(doc: PageDocument, id: string, toSectionId: string, toCol: number, toIndex: number): PageDocument {
  const next = structuredClone(doc);
  const found = locateWidget(next, id);
  const target = findSection(next, toSectionId);
  if (!found || !target) return doc;
  const [widget] = found.section.columns[found.colIndex].splice(found.index, 1);
  // Adjust index if moving within the same column and the source was before target.
  let insertAt = toIndex;
  if (found.section.id === toSectionId && found.colIndex === toCol && found.index < toIndex) insertAt -= 1;
  target.columns[toCol]?.splice(Math.max(0, Math.min(insertAt, target.columns[toCol].length)), 0, widget);
  return next;
}

export function moveSection(doc: PageDocument, id: string, toIndex: number): PageDocument {
  const next = structuredClone(doc);
  const from = next.sections.findIndex((s) => s.id === id);
  if (from < 0) return doc;
  const [section] = next.sections.splice(from, 1);
  next.sections.splice(Math.max(0, Math.min(toIndex, next.sections.length)), 0, section);
  return next;
}

export function duplicateWidget(doc: PageDocument, id: string): PageDocument {
  const next = structuredClone(doc);
  const found = locateWidget(next, id);
  if (!found) return doc;
  const copy: WidgetNode = structuredClone(found.widget);
  copy.id = uid("w");
  found.section.columns[found.colIndex].splice(found.index + 1, 0, copy);
  return next;
}

export function duplicateSection(doc: PageDocument, id: string): PageDocument {
  const next = structuredClone(doc);
  const from = next.sections.findIndex((s) => s.id === id);
  if (from < 0) return doc;
  const copy: SectionNode = structuredClone(next.sections[from]);
  copy.id = uid("sec");
  const remap = (w: WidgetNode) => ({ ...w, id: uid("w") });
  copy.columns = copy.columns.map((col) => col.map(remap));
  next.sections.splice(from + 1, 0, copy);
  return next;
}

/** Change a section's column layout, preserving widgets as far as possible. */
export function setColumnLayout(doc: PageDocument, sectionId: string, columns: number[]): PageDocument {
  const next = structuredClone(doc);
  const section = findSection(next, sectionId);
  if (!section) return doc;
  const kept = section.columns.slice(0, columns.length);
  while (kept.length < columns.length) kept.push([]);
  section.columns = kept;
  section.layout = { ...section.layout, columns: [...columns] };
  return next;
}

/** Merge incoming style/props from a field change into a cloned doc. */
export function patchWidgetProps(doc: PageDocument, id: string, key: string, value: unknown): PageDocument {
  const next = structuredClone(doc);
  const found = locateWidget(next, id);
  if (!found) return doc;
  (found.widget.props as Record<string, unknown>)[key] = value;
  return next;
}

export function patchWidgetStyle(doc: PageDocument, id: string, key: string, value: unknown): PageDocument {
  const next = structuredClone(doc);
  const found = locateWidget(next, id);
  if (!found) return doc;
  (found.widget.style as Record<string, unknown>)[key] = value;
  return next;
}

export function patchSectionLayout(doc: PageDocument, id: string, key: string, value: unknown): PageDocument {
  const next = structuredClone(doc);
  const section = findSection(next, id);
  if (!section) return doc;
  (section.layout as Record<string, unknown>)[key] = value;
  return next;
}
