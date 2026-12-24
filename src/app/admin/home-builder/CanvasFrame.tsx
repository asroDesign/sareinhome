"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";

const FRAME = '<!doctype html><html><head><meta name="viewport" content="width=device-width"></head><body></body></html>';
const noop = () => () => {};

/**
 * Renders the page inside an iframe of the chosen device width, scaled down
 * to fit the panel. The frame has its own viewport, so breakpoints respond to
 * the device being previewed rather than to the admin's window.
 */
export function CanvasFrame({ width, onKeyDown, children }: { width: number; onKeyDown: (e: KeyboardEvent) => void; children: ReactNode }) {
  const isClient = useSyncExternalStore(noop, () => true, () => false);
  const hostRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [body, setBody] = useState<HTMLElement | null>(null);
  const [box, setBox] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const observer = new ResizeObserver(([entry]) => setBox({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  /** Shares the panel's stylesheets and theme with the frame. */
  const onLoad = () => {
    const doc = frameRef.current?.contentDocument;
    if (!doc) return;
    for (const node of document.head.querySelectorAll('link[rel="stylesheet"], style')) doc.head.append(node.cloneNode(true));
    doc.body.className = document.body.className;
    setBody(doc.body);
  };

  useEffect(() => {
    if (!body) return;
    const root = body.ownerDocument.documentElement;
    const sync = () => {
      for (const name of ["lang", "dir", "class", "style", "data-theme"]) {
        const value = document.documentElement.getAttribute(name);
        if (value === null) root.removeAttribute(name);
        else root.setAttribute(name, value);
      }
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true });
    return () => observer.disconnect();
  }, [body]);

  // Shortcuts keep working while the focus is inside the canvas.
  useEffect(() => {
    const doc = body?.ownerDocument;
    window.addEventListener("keydown", onKeyDown);
    doc?.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      doc?.removeEventListener("keydown", onKeyDown);
    };
  }, [body, onKeyDown]);

  const scale = box.width ? Math.min(1, box.width / width) : 1;
  return (
    <div ref={hostRef} dir="ltr" className="relative size-full overflow-hidden">
      {isClient ? (
        <iframe
          ref={frameRef} srcDoc={FRAME} onLoad={onLoad} title="بوم صفحه‌ساز"
          className={`absolute top-0 origin-top-left bg-base-200 transition-opacity ${body && box.width ? "" : "opacity-0"}`}
          style={{ width, height: box.height / scale, left: (box.width - width * scale) / 2, transform: `scale(${scale})` }}
        />
      ) : null}
      {body ? createPortal(children, body) : <div className="skeleton absolute inset-0 rounded-none" />}
    </div>
  );
}
