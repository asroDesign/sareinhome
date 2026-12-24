import "server-only";
import { sanitizeCustomHtml } from "@/lib/rich-html";
import type { PageDocument } from "./types";

/**
 * Sanitizes every custom-HTML widget. Runs when a draft is saved, when it is
 * published, and again when the public page loads the document. Kept away
 * from doc.ts so the sanitizer never reaches the builder's browser bundle.
 */
export function sanitizePageDocument(doc: PageDocument): PageDocument {
  const next = structuredClone(doc);
  for (const widget of next.sections.flatMap((s) => s.columns.flat())) {
    if (widget.type === "html") widget.props.html = sanitizeCustomHtml(String(widget.props.html ?? ""));
  }
  return next;
}
