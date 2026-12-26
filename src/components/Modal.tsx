"use client";

import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/Icon";

/**
 * Dialog rendered in a portal. Closes on Escape, backdrop click, and the close button.
 * Keep `open` controlled by the parent; the body scroll is locked while it is open.
 */
export function Modal({
  open, onClose, title, description, children, widthClassName = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  widthClassName?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    const prev = document.body.style.overflow;
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[1000] grid place-items-center bg-black/50 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`w-full ${widthClassName} max-h-[90vh] overflow-y-auto rounded-box bg-base-100 shadow-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-base-200 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-base-content">{title}</h2>
            {description ? <p className="mt-1 text-xs text-base-content/65">{description}</p> : null}
          </div>
          <button type="button" onClick={onClose} aria-label="بستن" className="btn btn-ghost btn-sm btn-square">
            <Icon name="CloseSquare" size={18} />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
