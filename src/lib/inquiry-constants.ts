/** Client-safe constants for the daily-stay inquiry flow. */

/** Hosts may respond to an inquiry only within 20 minutes of its creation. */
export const INQUIRY_WINDOW_MS = 20 * 60 * 1000;
export const INQUIRY_WINDOW_MINUTES = 20;

/** Host-chosen offer validity (minutes). Min 15, max 24h, default 60. */
export const OFFER_VALIDITY_OPTIONS = [15, 30, 60, 120, 360, 720, 1440] as const;
export function clampOfferValidity(minutes: number | undefined): number {
  if (!Number.isFinite(minutes) || !minutes) return 60;
  return Math.min(1440, Math.max(15, Math.round(minutes)));
}
