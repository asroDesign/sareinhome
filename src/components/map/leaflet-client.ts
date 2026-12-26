// Leaflet is loaded only in the browser (dynamic import), so it stays out of the server bundle.
import type * as LeafletNS from "leaflet";

export type Leaflet = typeof LeafletNS;

export const OSM_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
export const OSM_ATTRIBUTION = '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
export const IRAN_CENTER: [number, number] = [32.4279, 53.688];

let leafletPromise: Promise<Leaflet> | null = null;

export function loadLeaflet(): Promise<Leaflet> {
  if (!leafletPromise) {
    leafletPromise = import("leaflet").then((mod) => (mod.default ?? mod) as Leaflet);
  }
  return leafletPromise;
}

/** Round to 6 decimals (about 0.1 m), which is enough for a building. */
export function roundCoord(n: number): number {
  return Math.round(n * 1e6) / 1e6;
}
