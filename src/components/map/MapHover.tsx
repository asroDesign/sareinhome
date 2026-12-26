"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

type Ctx = { hoveredId: number | null; setHoveredId: (id: number | null) => void };
const MapHoverContext = createContext<Ctx | null>(null);

/** Shares the hovered listing between the list and the map. */
export function MapHoverProvider({ children }: { children: ReactNode }) {
  const [hoveredId, setHoveredId] = useState<number | null>(null);
  const value = useMemo(() => ({ hoveredId, setHoveredId }), [hoveredId]);
  return <MapHoverContext.Provider value={value}>{children}</MapHoverContext.Provider>;
}

export function useMapHover(): Ctx {
  const ctx = useContext(MapHoverContext);
  if (!ctx) return { hoveredId: null, setHoveredId: () => {} };
  return ctx;
}

/** Wraps a list card so that hovering it highlights the matching pin. */
export function HoverListItem({ id, children }: { id: number; children: ReactNode }) {
  const { hoveredId, setHoveredId } = useMapHover();
  const active = hoveredId === id;
  return (
    <div
      onMouseEnter={() => setHoveredId(id)}
      onMouseLeave={() => setHoveredId(null)}
      className={`rounded-box transition ${active ? "ring-2 ring-primary ring-offset-2 ring-offset-base-200" : ""}`}
    >
      {children}
    </div>
  );
}
