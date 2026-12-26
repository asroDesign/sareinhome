"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import type * as LeafletNS from "leaflet";
import { useRouter } from "next/navigation";
import { propertyHref } from "@/lib/property-url";
import { IRAN_CENTER, OSM_ATTRIBUTION, OSM_TILE_URL, loadLeaflet, type Leaflet } from "./leaflet-client";
import { useMapHover } from "./MapHover";

export type MapPin = { id: number; slug: string; title: string; lat: number; lng: number; label: string };

type Callbacks = { onHover: (id: number | null) => void; onOpen: (slug: string) => void };
type Entry = { marker: LeafletNS.Marker; point: MapPin };

/**
 * Listings on a map. Hovering a pin highlights its card in the list (and the reverse).
 * Clicking a pin opens the listing page.
 */
export function ListingsMap({ points, heightClassName = "h-[70vh]" }: { points: MapPin[]; heightClassName?: string }) {
  const router = useRouter();
  const { hoveredId, setHoveredId } = useMapHover();
  const elRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletNS.Map | null>(null);
  const libRef = useRef<Leaflet | null>(null);
  const markersRef = useRef(new Map<number, Entry>());
  const pointsRef = useRef<MapPin[]>(points);
  const hoveredRef = useRef<number | null>(hoveredId);
  const callbacksRef = useRef<Callbacks>({ onHover: setHoveredId, onOpen: (slug) => router.push(propertyHref(slug)) });

  useEffect(() => {
    callbacksRef.current = { onHover: setHoveredId, onOpen: (slug) => router.push(propertyHref(slug)) };
  }, [router, setHoveredId]);

  // Create the map once and draw the pins.
  useEffect(() => {
    let cancelled = false;
    const markers = markersRef.current;
    let map: LeafletNS.Map | null = null;
    loadLeaflet().then((L) => {
      if (cancelled || !elRef.current) return;
      map = L.map(elRef.current, { zoomControl: true, scrollWheelZoom: false });
      map.setView(IRAN_CENTER, 5);
      L.tileLayer(OSM_TILE_URL, { maxZoom: 19, attribution: OSM_ATTRIBUTION }).addTo(map);
      mapRef.current = map;
      libRef.current = L;
      drawPins(map, L, pointsRef.current, hoveredRef.current, callbacksRef, markers);
      fitPoints(map, L, pointsRef.current);
      setTimeout(() => map?.invalidateSize(), 50);
    });
    return () => {
      cancelled = true;
      markers.clear();
      map?.remove();
      mapRef.current = null;
      libRef.current = null;
    };
  }, []);

  // Redraw only when the set of listings changes.
  const pointsKey = points.map((p) => p.id).join(",");
  useEffect(() => {
    pointsRef.current = points;
    const map = mapRef.current;
    const L = libRef.current;
    if (!map || !L) return;
    drawPins(map, L, points, hoveredRef.current, callbacksRef, markersRef.current);
    fitPoints(map, L, points);
    // `points` is read through pointsKey; a new array with the same ids needs no redraw.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pointsKey]);

  // Highlight the pin that matches the hovered card or pin.
  useEffect(() => {
    const prev = hoveredRef.current;
    hoveredRef.current = hoveredId;
    const L = libRef.current;
    const markers = markersRef.current;
    if (!L) return;
    if (prev !== null) restyle(markers.get(prev), L, false);
    if (hoveredId !== null) restyle(markers.get(hoveredId), L, true);
  }, [hoveredId]);

  return (
    <div className="relative">
      <div ref={elRef} className={`${heightClassName} w-full overflow-hidden rounded-box border border-base-300 bg-base-200`} />
      {points.length === 0 ? (
        <div className="pointer-events-none absolute inset-0 grid place-items-center rounded-box bg-base-100/80 text-sm text-base-content/70">
          آگهی‌ای با موقعیت روی نقشه ثبت نشده است.
        </div>
      ) : null}
    </div>
  );
}

function drawPins(
  map: LeafletNS.Map,
  L: Leaflet,
  points: MapPin[],
  activeId: number | null,
  callbacksRef: { current: Callbacks },
  markers: Map<number, Entry>,
) {
  for (const { marker } of markers.values()) marker.remove();
  markers.clear();
  for (const point of points) {
    const marker = L.marker([point.lat, point.lng], {
      icon: pinIcon(L, point.label, point.id === activeId),
      title: point.title,
      keyboard: true,
    }).addTo(map);
    marker.on("mouseover", () => callbacksRef.current.onHover(point.id));
    marker.on("mouseout", () => callbacksRef.current.onHover(null));
    marker.on("click", () => callbacksRef.current.onOpen(point.slug));
    markers.set(point.id, { marker, point });
  }
}

function fitPoints(map: LeafletNS.Map, L: Leaflet, points: MapPin[]) {
  if (points.length === 1) map.setView([points[0].lat, points[0].lng], 14);
  else if (points.length > 1) map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng] as [number, number])).pad(0.15));
}

function restyle(entry: Entry | undefined, L: Leaflet, active: boolean) {
  if (!entry) return;
  entry.marker.setIcon(pinIcon(L, entry.point.label, active));
  entry.marker.setZIndexOffset(active ? 1000 : 0);
}

function pinIcon(L: Leaflet, label: string, active: boolean) {
  const bg = active ? "#1f2937" : "var(--site-brand-accessible,#059669)";
  const scale = active ? "transform:scale(1.12);" : "";
  return L.divIcon({
    className: "",
    html: `<div style="${scale}transition:transform .15s;background:${bg};color:#fff;padding:4px 8px;border-radius:8px;font-size:11px;font-weight:700;box-shadow:0 2px 6px rgba(0,0,0,.3);white-space:nowrap;font-family:inherit;cursor:pointer;">${escapeHtml(label)}</div>`,
    iconSize: [90, 24],
    iconAnchor: [45, 12],
  });
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] ?? c));
}
