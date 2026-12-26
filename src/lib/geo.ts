// Optional listing location. Both values must be present together, or both absent.

export type GeoPoint = { lat: number; lng: number };

/** Parses latitude and longitude from a request body. "" / null / undefined mean "no location". */
export function parseGeoPoint(lat: unknown, lng: unknown): { ok: true; value: GeoPoint | null } | { ok: false } {
  const empty = (v: unknown) => v === undefined || v === null || v === "";
  if (empty(lat) && empty(lng)) return { ok: true, value: null };
  if (empty(lat) || empty(lng)) return { ok: false };
  const la = typeof lat === "number" ? lat : Number(lat);
  const ln = typeof lng === "number" ? lng : Number(lng);
  if (!Number.isFinite(la) || !Number.isFinite(ln)) return { ok: false };
  if (la < -90 || la > 90 || ln < -180 || ln > 180) return { ok: false };
  return { ok: true, value: { lat: Math.round(la * 1e6) / 1e6, lng: Math.round(ln * 1e6) / 1e6 } };
}

export const GEO_ERROR = "موقعیت روی نقشه معتبر نیست. نقطه را دوباره روی نقشه انتخاب کنید یا آن را پاک کنید.";
