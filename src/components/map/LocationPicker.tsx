"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import type * as LeafletNS from "leaflet";
import { Icon } from "@/components/Icon";
import { IRAN_CENTER, OSM_ATTRIBUTION, OSM_TILE_URL, loadLeaflet, roundCoord, type Leaflet } from "./leaflet-client";

export type LatLng = { lat: number; lng: number };

/**
 * Optional map pin for a listing location. Click the map to place the pin, drag it to adjust,
 * or clear it. Leaving it empty is allowed.
 */
export function LocationPicker({ value, onChange }: { value: LatLng | null; onChange: (v: LatLng | null) => void }) {
  const elRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletNS.Map | null>(null);
  const markerRef = useRef<LeafletNS.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  const [L, setL] = useState<Leaflet | null>(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => { onChangeRef.current = onChange; }, [onChange]);

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    let map: LeafletNS.Map | null = null;
    loadLeaflet()
      .then((lib) => {
        if (cancelled || !elRef.current) return;
        map = lib.map(elRef.current, { zoomControl: true, scrollWheelZoom: false });
        map.setView(IRAN_CENTER, 5);
        lib.tileLayer(OSM_TILE_URL, { maxZoom: 19, attribution: OSM_ATTRIBUTION }).addTo(map);
        map.on("click", (e: LeafletNS.LeafletMouseEvent) => {
          onChangeRef.current({ lat: roundCoord(e.latlng.lat), lng: roundCoord(e.latlng.lng) });
        });
        mapRef.current = map;
        setL(lib);
        // The map may mount inside a hidden step; recalculate its size once it is visible.
        setTimeout(() => map?.invalidateSize(), 50);
      })
      .catch(() => { if (!cancelled) setLoadError(true); });
    return () => {
      cancelled = true;
      map?.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  // Keep the pin in sync with the value.
  useEffect(() => {
    const map = mapRef.current;
    if (!L || !map) return;
    if (!value) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }
    if (markerRef.current) {
      markerRef.current.setLatLng([value.lat, value.lng]);
    } else {
      const marker = L.marker([value.lat, value.lng], { draggable: true, icon: pinIcon(L) }).addTo(map);
      marker.on("dragend", () => {
        const pos = marker.getLatLng();
        onChangeRef.current({ lat: roundCoord(pos.lat), lng: roundCoord(pos.lng) });
      });
      markerRef.current = marker;
    }
  }, [L, value]);

  return (
    <div className="space-y-2">
      <div className="relative">
        <div ref={elRef} className="h-72 w-full overflow-hidden rounded-box border border-base-300 bg-base-200" />
        {!L && !loadError ? (
          <div className="pointer-events-none absolute inset-0 grid place-items-center text-xs text-base-content/65">در حال بارگذاری نقشه...</div>
        ) : null}
        {loadError ? (
          <div className="absolute inset-0 grid place-items-center text-xs text-error">نقشه بارگذاری نشد. بدون موقعیت هم می‌توانید آگهی را ثبت کنید.</div>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-base-content/70">
        {value ? (
          <span className="inline-flex items-center gap-1.5 font-num" dir="ltr">
            <Icon name="MapPin" size={14} className="text-primary" />
            {value.lat.toFixed(6)}, {value.lng.toFixed(6)}
          </span>
        ) : (
          <span>روی نقشه کلیک کنید تا موقعیت ملک ثبت شود (اختیاری).</span>
        )}
        {value ? (
          <button type="button" onClick={() => onChange(null)} className="btn btn-ghost btn-xs">پاک‌کردن موقعیت</button>
        ) : null}
      </div>
    </div>
  );
}

function pinIcon(L: Leaflet) {
  return L.divIcon({
    className: "",
    html: '<div style="width:24px;height:24px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:var(--site-brand-accessible,#059669);border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35)"></div>',
    iconSize: [24, 24],
    iconAnchor: [12, 24],
  });
}
