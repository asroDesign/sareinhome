import type { CSSProperties } from "react";

/** Sneat primary. */
export const DEFAULT_THEME_PRIMARY = "#696cff";
/** Default before the Sneat redesign; a stored copy means "never customised". */
export const LEGACY_DEFAULT_THEME_PRIMARY = "#244a35";

export function normalizeThemeColor(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const color = value.trim();
  return /^#[\da-f]{6}$/i.test(color) ? color.toLowerCase() : null;
}

type Hsl = { h: number; s: number; l: number };
type Rgb = { r: number; g: number; b: number };

function hexToRgb(hex: string): Rgb {
  return {
    r: Number.parseInt(hex.slice(1, 3), 16),
    g: Number.parseInt(hex.slice(3, 5), 16),
    b: Number.parseInt(hex.slice(5, 7), 16),
  };
}

function hslToHex({ h, s, l }: Hsl): string {
  const chroma = (1 - Math.abs(2 * l - 1)) * s;
  const x = chroma * (1 - Math.abs(((h / 60) % 2) - 1));
  const match = l - chroma / 2;
  let rgb: Rgb;
  if (h < 60) rgb = { r: chroma, g: x, b: 0 };
  else if (h < 120) rgb = { r: x, g: chroma, b: 0 };
  else if (h < 180) rgb = { r: 0, g: chroma, b: x };
  else if (h < 240) rgb = { r: 0, g: x, b: chroma };
  else if (h < 300) rgb = { r: x, g: 0, b: chroma };
  else rgb = { r: chroma, g: 0, b: x };
  const channel = (value: number) => Math.round((value + match) * 255).toString(16).padStart(2, "0");
  return `#${channel(rgb.r)}${channel(rgb.g)}${channel(rgb.b)}`;
}

function rgbToHsl(hex: string): Hsl {
  const { r: red, g: green, b: blue } = hexToRgb(hex);
  const r = red / 255;
  const g = green / 255;
  const b = blue / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (delta) {
    s = delta / (1 - Math.abs(2 * l - 1));
    if (max === r) h = 60 * (((g - b) / delta) % 6);
    else if (max === g) h = 60 * ((b - r) / delta + 2);
    else h = 60 * ((r - g) / delta + 4);
  }
  return { h: (h + 360) % 360, s, l };
}

function luminance(hex: string): number {
  const channels = Object.values(hexToRgb(hex)).map((value) => {
    const normalized = value / 255;
    return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

function contrastRatio(a: string, b: string): number {
  const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

function readableText(hex: string): string {
  return contrastRatio(hex, "#ffffff") >= contrastRatio(hex, "#132019") ? "#ffffff" : "#132019";
}

function readableWithWhite(hex: string): string {
  const hsl = rgbToHsl(hex);
  let candidate = hex;
  let lightness = hsl.l;
  while (contrastRatio(candidate, "#ffffff") < 4 && lightness > 0.06) {
    lightness = Math.max(0.04, lightness - 0.04);
    candidate = hslToHex({ ...hsl, l: lightness });
  }
  return candidate;
}

/** Lightens a brand colour until it stands out from the dark cards (#2b2c40). */
function readableOnDark(hex: string): string {
  const hsl = rgbToHsl(hex);
  let candidate = hex;
  let lightness = hsl.l;
  while (contrastRatio(candidate, "#2b2c40") < 3 && lightness < 0.9) {
    lightness = Math.min(0.92, lightness + 0.04);
    candidate = hslToHex({ ...hsl, l: lightness });
  }
  return candidate;
}

function mix(hex: string, other: string, amount: number): string {
  const a = hexToRgb(hex);
  const b = hexToRgb(other);
  const channel = (key: keyof Rgb) => Math.round(a[key] * (1 - amount) + b[key] * amount).toString(16).padStart(2, "0");
  return `#${channel("r")}${channel("g")}${channel("b")}`;
}

export function siteThemeStyle(value: string): CSSProperties {
  const primary = normalizeThemeColor(value) ?? DEFAULT_THEME_PRIMARY;
  const base = rgbToHsl(primary);
  const secondary = hslToHex({
    h: (base.h + 22) % 360,
    s: Math.min(0.72, Math.max(0.28, base.s)),
    l: Math.min(0.46, Math.max(0.3, base.l + 0.12)),
  });
  const accent = hslToHex({
    h: (base.h + 290) % 360,
    s: Math.min(0.72, Math.max(0.35, base.s * 0.9)),
    l: 0.66,
  });
  const brandAccessible = readableWithWhite(primary);
  const secondaryAccessible = readableWithWhite(secondary);
  const footer = "#2b2c40";

  // Brand-only variables. Deliberately NO --color-* tokens here: an inline
  // style on <html> beats every [data-theme] rule, which would freeze the
  // whole palette in light mode and break dark mode entirely. The
  // --color-* tokens are defined per-theme in globals.css, derived from
  // these --site-* variables.
  return {
    "--site-brand": primary,
    "--site-brand-strong": mix(primary, "#10251a", 0.24),
    "--site-brand-soft": mix(primary, "#ffffff", 0.93),
    "--site-brand-accessible": brandAccessible,
    "--site-brand-on-dark": readableOnDark(primary),
    "--site-secondary": secondary,
    "--site-secondary-accessible": secondaryAccessible,
    "--site-footer": footer,
  } as CSSProperties;
}

/** Light-mode --color-* preview tokens for the admin settings preview box
 *  only (it renders against the current page theme, not the chosen one). */
export function siteThemePreviewStyle(value: string): CSSProperties {
  const primary = normalizeThemeColor(value) ?? DEFAULT_THEME_PRIMARY;
  const base = rgbToHsl(primary);
  const secondary = hslToHex({
    h: (base.h + 22) % 360,
    s: Math.min(0.72, Math.max(0.28, base.s)),
    l: Math.min(0.46, Math.max(0.3, base.l + 0.12)),
  });
  const accent = hslToHex({
    h: (base.h + 290) % 360,
    s: Math.min(0.72, Math.max(0.35, base.s * 0.9)),
    l: 0.66,
  });
  return {
    ...siteThemeStyle(value),
    "--color-primary": readableWithWhite(primary),
    "--color-primary-content": "#ffffff",
    "--color-secondary": readableWithWhite(secondary),
    "--color-secondary-content": "#ffffff",
    "--color-accent": accent,
    "--color-accent-content": readableText(accent),
    "--color-info": readableWithWhite(secondary),
    "--color-info-content": "#ffffff",
    "--color-neutral": "#2b2c40",
    "--color-neutral-content": "#ffffff",
    "--color-base-100": "#ffffff",
    "--color-base-200": "#f5f5f9",
    "--color-base-300": "#e4e6e8",
    "--color-base-content": "#384551",
  } as CSSProperties;
}
