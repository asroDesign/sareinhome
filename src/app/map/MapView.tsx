"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { formatArea, formatPrice, toFa } from "@/lib/format";
import { DEAL_LABELS } from "@/lib/constants";
import { propertyHref } from "@/lib/property-url";
import { Icon } from "@/components/Icon";

type Point = {
  id: number;
  slug: string;
  title: string;
  lat: number;
  lng: number;
  coverImage: string | null;
  price: number | null;
  rentPrice: number | null;
  mortgagePrice: number | null;
  dailyPrice: number | null;
  area: number | null;
  rooms: number | null;
  cityName: string | null;
  neighborhoodName: string | null;
  categoryName: string | null;
  dealType: string | null;
};

declare global {
  interface Window {
    L?: {
      map: (el: HTMLElement, opts?: unknown) => LeafletMap;
      tileLayer: (url: string, opts?: unknown) => { addTo: (m: LeafletMap) => void };
      marker: (
        latlng: [number, number],
        opts?: { icon?: LeafletIcon }
      ) => {
        addTo: (m: LeafletMap) => LeafletMarker;
        bindPopup: (html: string) => LeafletMarker;
        remove: () => void;
      };
      divIcon: (opts: { html: string; className?: string; iconSize?: [number, number] }) => LeafletIcon;
      latLngBounds: (points: [number, number][]) => { pad: (n: number) => unknown };
    };
  }
}
type LeafletMap = { fitBounds: (bounds: unknown) => void; remove: () => void; setView: (c: [number, number], z: number) => void };
type LeafletMarker = { on: (evt: string, cb: () => void) => LeafletMarker; remove: () => void };
type LeafletIcon = unknown;

function priceOf(p: Point): string {
  if (p.dealType === "daily" && p.dailyPrice) return `${formatPrice(p.dailyPrice)}/شب`;
  if (p.dealType === "rent" && (p.mortgagePrice || p.rentPrice)) {
    return `ود ${formatPrice(p.mortgagePrice)}`;
  }
  if (p.dealType === "mortgage" && p.mortgagePrice) return formatPrice(p.mortgagePrice);
  return formatPrice(p.price);
}

export default function MapView({ points, fixedDealType }: { points: Point[]; fixedDealType?: string }) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<LeafletMap | null>(null);
  const markersRef = useRef<Array<{ remove: () => void }>>([]);
  const [selected, setSelected] = useState<Point | null>(null);
  const [ready, setReady] = useState(false);
  const [dealFilter, setDealFilter] = useState<string>(fixedDealType ?? "");
  const [cityFilter, setCityFilter] = useState<string>("");
  const [search, setSearch] = useState<string>("");

  const availableCities = useMemo(() => {
    const set = new Map<string, string>();
    for (const p of points) if (p.cityName) set.set(p.cityName, p.cityName);
    return Array.from(set.keys()).sort();
  }, [points]);

  const filteredPoints = useMemo(() => {
    return points.filter((p) => {
      if (dealFilter && p.dealType !== dealFilter) return false;
      if (cityFilter && p.cityName !== cityFilter) return false;
      if (search && !`${p.title} ${p.neighborhoodName ?? ""} ${p.cityName ?? ""}`.includes(search)) return false;
      return true;
    });
  }, [points, dealFilter, cityFilter, search]);

  // Load Leaflet from CDN
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.L) {
      setReady(true);
      return;
    }
    const cssId = "leaflet-css";
    if (!document.getElementById(cssId)) {
      const l = document.createElement("link");
      l.id = cssId;
      l.rel = "stylesheet";
      l.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(l);
    }
    const scriptId = "leaflet-js";
    if (!document.getElementById(scriptId)) {
      const s = document.createElement("script");
      s.id = scriptId;
      s.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
      s.onload = () => setReady(true);
      document.body.appendChild(s);
    } else {
      setReady(true);
    }
  }, []);

  // Initialize map once
  useEffect(() => {
    if (!ready || !mapRef.current || !window.L || mapInstance.current) return;
    const L = window.L;
    const map = L.map(mapRef.current, { zoomControl: true }) as LeafletMap;
    map.setView([32.4279, 53.688], 5);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "© OpenStreetMap",
    }).addTo(map);
    mapInstance.current = map;
    return () => {
      map.remove();
      mapInstance.current = null;
    };
  }, [ready]);

  // Refresh markers whenever the filtered set changes
  useEffect(() => {
    if (!ready || !mapInstance.current || !window.L) return;
    const L = window.L;
    // Clear previous markers
    for (const m of markersRef.current) m.remove();
    markersRef.current = [];

    const latlngs: [number, number][] = [];
    for (const p of filteredPoints) {
      const icon = L.divIcon({
        className: "custom-marker",
        html: `<div style="background:var(--site-brand-accessible);color:#fff;padding:4px 8px;border-radius:8px;font-size:11px;font-weight:700;box-shadow:0 2px 6px rgba(0,0,0,0.25);white-space:nowrap;font-family:inherit;">${priceOf(p)}</div>`,
        iconSize: [80, 24],
      });
      const marker = L.marker([p.lat, p.lng], { icon }).addTo(mapInstance.current!) as LeafletMarker & { remove: () => void };
      marker.on("click", () => setSelected(p));
      markersRef.current.push(marker);
      latlngs.push([p.lat, p.lng]);
    }
    if (latlngs.length > 0) {
      mapInstance.current!.fitBounds(L.latLngBounds(latlngs).pad(0.2));
    }
  }, [ready, filteredPoints]);

  return (
    <div className="space-y-3">
      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="جستجو در عنوان / محله / شهر..."
          className="min-w-[180px] flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-500"
        />
        {!fixedDealType ? (
          <select value={dealFilter} onChange={(e) => setDealFilter(e.target.value)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs">
            <option value="">همه معاملات</option>
            {Object.entries(DEAL_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        ) : null}
        <select value={cityFilter} onChange={(e) => setCityFilter(e.target.value)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs">
          <option value="">همه شهرها</option>
          {availableCities.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">
          {toFa(filteredPoints.length)} آگهی
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <div className="relative">
          <div ref={mapRef} className="h-[75vh] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100" />
          {!ready ? (
            <div className="pointer-events-none absolute inset-0 grid place-items-center text-slate-500">در حال بارگذاری نقشه...</div>
          ) : null}
        </div>
        <aside className="max-h-[75vh] space-y-2 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-3">
          <div className="sticky top-0 -mx-3 -mt-3 border-b border-slate-100 bg-white px-3 py-2 text-xs font-bold text-slate-700">
            آخرین آگهی‌ها ({toFa(filteredPoints.length)})
          </div>
          {filteredPoints.length === 0 ? (
            <div className="grid place-items-center py-8 text-center text-xs text-slate-400">
              <div>
                <div className="text-base-content/35"><Icon name="SearchNormal1" size={32} /></div>
                <div className="mt-2">آگهی‌ای با این فیلترها یافت نشد</div>
              </div>
            </div>
          ) : null}
          {filteredPoints.slice(0, 60).map((p) => (
          <button
            key={p.id}
            onClick={() => {
              setSelected(p);
              mapInstance.current?.setView([p.lat, p.lng], 14);
            }}
            className="flex w-full items-center gap-3 rounded-xl p-2 text-right hover:bg-slate-50"
          >
            <div className="h-16 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-100">
              {p.coverImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.coverImage} alt="" className="h-full w-full object-cover" />
              ) : null}
            </div>
            <div className="min-w-0 flex-1">
              <div className="line-clamp-1 text-xs font-bold text-slate-900">{p.title}</div>
              <div className="mt-0.5 text-[10px] text-slate-500">
                {p.neighborhoodName}، {p.cityName}
              </div>
              <div className="mt-1 text-[11px] font-bold text-emerald-700 font-num">{priceOf(p)}</div>
            </div>
          </button>
        ))}
        </aside>
      </div>

      {/* Modal — rendered via portal to escape any local stacking context */}
      {selected && typeof document !== "undefined"
        ? createPortal(
            <div
              className="fixed inset-0 grid place-items-center bg-black/70 p-4 backdrop-blur-sm"
              style={{ zIndex: 100000 }}
              onClick={() => setSelected(null)}
            >
              <div
                className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="relative aspect-video bg-slate-100">
                  {selected.coverImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={selected.coverImage} alt={selected.title} className="h-full w-full object-cover" />
                  ) : null}
                  <button
                    onClick={() => setSelected(null)}
                    className="absolute top-3 left-3 grid h-9 w-9 place-items-center rounded-full bg-black/50 text-white backdrop-blur hover:bg-black/70"
                  >
                    <Icon name="CloseSquare" size={18} />
                  </button>
                </div>
                <div className="p-5">
                  <div className="text-xs text-slate-500">{selected.categoryName}</div>
                  <h3 className="mt-1 text-lg font-bold text-slate-900">{selected.title}</h3>
                  <div className="mt-2 text-xs text-slate-500">
                    <Icon name="MapPin" size={13} className="ml-1 inline-block align-middle" /> {selected.neighborhoodName}، {selected.cityName}
                  </div>
                  <div className="mt-3 flex gap-4 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1"><Icon name="Ruler" size={13} /> {formatArea(selected.area)}</span>
                    {selected.rooms ? <span className="inline-flex items-center gap-1"><Icon name="BedDouble" size={13} /> {toFa(selected.rooms)} خواب</span> : null}
                  </div>
                  <div className="mt-4 text-lg font-extrabold text-emerald-700 font-num">{priceOf(selected)}</div>
                  <div className="mt-4 flex gap-2">
                    <Link
                      href={propertyHref(selected.slug)}
                      className="flex-1 rounded-lg bg-emerald-600 py-2.5 text-center text-sm font-bold text-white hover:bg-emerald-700"
                    >
                      مشاهده آگهی کامل
                    </Link>
                    <button
                      onClick={() => setSelected(null)}
                      className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold"
                    >
                      بستن
                    </button>
                  </div>
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </div>
  );
}
