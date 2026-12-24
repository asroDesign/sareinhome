/**
 * Pure document operations for the page builder. Each one copies only the
 * path it changes, so untouched sections and widgets keep their identity and
 * the memoised canvas re-renders just the edited part.
 */
import { createSection, createWidget, uid, type PageDocument, type SectionNode, type WidgetNode } from "./types";
import { WIDGET_MAP } from "./catalog";

const clamp = (value: number, max: number) => Math.max(0, Math.min(value, max));
const insertAt = <T,>(list: T[], index: number, item: T): T[] => {
  const at = clamp(index, list.length);
  return [...list.slice(0, at), item, ...list.slice(at)];
};

/** Locate a widget by id across all sections/columns. */
export function locateWidget(doc: PageDocument, id: string): { section: SectionNode; colIndex: number; index: number; widget: WidgetNode } | null {
  for (const section of doc.sections) {
    for (let c = 0; c < section.columns.length; c++) {
      const index = section.columns[c].findIndex((w) => w.id === id);
      if (index >= 0) return { section, colIndex: c, index, widget: section.columns[c][index] };
    }
  }
  return null;
}

function mapSection(doc: PageDocument, id: string, change: (section: SectionNode) => SectionNode): PageDocument {
  if (!doc.sections.some((s) => s.id === id)) return doc;
  return { ...doc, sections: doc.sections.map((s) => (s.id === id ? change(s) : s)) };
}

function mapColumn(doc: PageDocument, sectionId: string, colIndex: number, change: (widgets: WidgetNode[]) => WidgetNode[]): PageDocument {
  return mapSection(doc, sectionId, (s) => (s.columns[colIndex] ? { ...s, columns: s.columns.map((col, i) => (i === colIndex ? change(col) : col)) } : s));
}

export function updateWidget(doc: PageDocument, id: string, change: (widget: WidgetNode) => WidgetNode): PageDocument {
  const found = locateWidget(doc, id);
  if (!found) return doc;
  return mapColumn(doc, found.section.id, found.colIndex, (col) => col.map((w) => (w.id === id ? change(w) : w)));
}

export function addSection(doc: PageDocument, atIndex: number, columns: number[] = [100]): PageDocument {
  return { ...doc, sections: insertAt(doc.sections, atIndex, createSection(columns)) };
}

export function addWidget(doc: PageDocument, sectionId: string, colIndex: number, atIndex: number, type: string): PageDocument {
  const widget = createWidget(type, WIDGET_MAP[type]?.defaults ?? {});
  return mapColumn(doc, sectionId, colIndex, (col) => insertAt(col, atIndex, widget));
}

export function updateSection(doc: PageDocument, id: string, patch: Partial<SectionNode>): PageDocument {
  return mapSection(doc, id, (s) => ({ ...s, ...patch }));
}

export function removeWidget(doc: PageDocument, id: string): PageDocument {
  const found = locateWidget(doc, id);
  if (!found) return doc;
  return mapColumn(doc, found.section.id, found.colIndex, (col) => col.filter((w) => w.id !== id));
}

export function removeSection(doc: PageDocument, id: string): PageDocument {
  return { ...doc, sections: doc.sections.filter((s) => s.id !== id) };
}

export function moveWidget(doc: PageDocument, id: string, toSectionId: string, toCol: number, toIndex: number): PageDocument {
  const found = locateWidget(doc, id);
  const target = doc.sections.find((s) => s.id === toSectionId);
  if (!found || !target?.columns[toCol]) return doc;
  // Removing the widget first shifts later positions of the same column by one.
  const sameColumn = found.section.id === toSectionId && found.colIndex === toCol;
  const index = sameColumn && found.index < toIndex ? toIndex - 1 : toIndex;
  if (sameColumn && index === found.index) return doc;
  return mapColumn(removeWidget(doc, id), toSectionId, toCol, (col) => insertAt(col, index, found.widget));
}

/** `toIndex` is a gap between sections as shown on the canvas (0 = before the first). */
export function moveSection(doc: PageDocument, id: string, toIndex: number): PageDocument {
  const from = doc.sections.findIndex((s) => s.id === id);
  if (from < 0) return doc;
  const index = from < toIndex ? toIndex - 1 : toIndex;
  if (index === from) return doc;
  return { ...doc, sections: insertAt(doc.sections.filter((s) => s.id !== id), index, doc.sections[from]) };
}

export function duplicateWidget(doc: PageDocument, id: string): PageDocument {
  const found = locateWidget(doc, id);
  if (!found) return doc;
  const copy: WidgetNode = { ...structuredClone(found.widget), id: uid("w") };
  return mapColumn(doc, found.section.id, found.colIndex, (col) => insertAt(col, found.index + 1, copy));
}

export function duplicateSection(doc: PageDocument, id: string): PageDocument {
  const from = doc.sections.findIndex((s) => s.id === id);
  if (from < 0) return doc;
  const copy: SectionNode = { ...structuredClone(doc.sections[from]), id: uid("sec") };
  copy.columns = copy.columns.map((col) => col.map((w) => ({ ...w, id: uid("w") })));
  return { ...doc, sections: insertAt(doc.sections, from + 1, copy) };
}

/** Change a section's column layout; widgets of dropped columns move to the last kept one. */
export function setColumnLayout(doc: PageDocument, sectionId: string, columns: number[]): PageDocument {
  return mapSection(doc, sectionId, (s) => {
    const next = columns.map((_, i) => s.columns[i] ?? []);
    const overflow = s.columns.slice(columns.length).flat();
    if (overflow.length) next[next.length - 1] = [...next[next.length - 1], ...overflow];
    return { ...s, columns: next, layout: { ...s.layout, columns: [...columns] } };
  });
}

export function patchWidgetProps(doc: PageDocument, id: string, key: string, value: unknown): PageDocument {
  return updateWidget(doc, id, (w) => ({ ...w, props: { ...w.props, [key]: value } as WidgetNode["props"] }));
}

export function patchWidgetStyle(doc: PageDocument, id: string, key: string, value: unknown): PageDocument {
  return updateWidget(doc, id, (w) => ({ ...w, style: { ...w.style, [key]: value } }));
}

export function patchSectionLayout(doc: PageDocument, id: string, key: string, value: unknown): PageDocument {
  return mapSection(doc, id, (s) => ({ ...s, layout: { ...s.layout, [key]: value } }));
}
