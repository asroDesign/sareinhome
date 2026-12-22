"use client";

/**
 * Icon system — Minimals-style: all icons come from Iconify using the
 * Google Material icon set (`ic:round-*`). Icons are registered locally
 * (only the ones this project uses), so rendering never depends on a CDN.
 *
 * Public API is unchanged from the previous Lucide-based component:
 * `<Icon name="SearchNormal1" size={18} />`.
 */
import { Icon as IconifyIcon, addCollection } from "@iconify/react";
import iconCollection from "./iconify-ic.json";

let registered = false;
function ensureIcons() {
  if (registered) return;
  registered = true;
  addCollection(iconCollection as Parameters<typeof addCollection>[0]);
}

export type IconVariant = "Linear" | "Outline" | "Broken" | "Bold" | "Bulk" | "TwoTone";

/** Every icon name used in the app → its Material (ic:round-*) icon. */
const iconMap = {
  Activity: "ic:round-local-activity", Add: "ic:round-add", AddSquare: "ic:round-add-box",
  AlignRight: "ic:round-format-align-right", ArrowDown2: "ic:round-arrow-downward",
  ArrowLeft2: "ic:round-arrow-back", ArrowLeftRight: "ic:round-swap-horiz",
  ArrowRight2: "ic:round-arrow-forward", ArrowUp2: "ic:round-arrow-upward",
  BadgeCheck: "ic:round-verified", Bath: "ic:round-bathtub", BedDouble: "ic:round-bed",
  Bookmark2: "ic:round-bookmark", Box1: "ic:round-account-box", Brodcast: "ic:round-radio",
  Building2: "ic:round-apartment", Buildings2: "ic:round-domain", Calculator: "ic:round-calculate",
  Calendar: "ic:round-calendar-month", Calendar1: "ic:round-event", Call: "ic:round-call",
  Car: "ic:round-directions-car", Card: "ic:round-credit-card", Category: "ic:round-category",
  Category2: "ic:round-grid-view", Chart: "ic:round-bar-chart", ChartSquare: "ic:round-insert-chart",
  ClipboardText: "ic:round-assignment", Clock: "ic:round-access-time", CloseCircle: "ic:round-cancel",
  CloseSquare: "ic:round-close", Code: "ic:round-code", Compass: "ic:round-compass-calibration",
  Copy: "ic:round-content-copy", Crown1: "ic:round-emoji-events", Dislike: "ic:round-thumb-down",
  Document: "ic:round-description", DocumentText: "ic:round-article", DocumentText1: "ic:round-sticky-note-2",
  Edit2: "ic:round-edit", Element3: "ic:round-dashboard", EmptyWallet: "ic:round-account-balance-wallet",
  Eye: "ic:round-visibility", EyeSlash: "ic:round-visibility-off", FileCheck2: "ic:round-check-circle",
  Flag: "ic:round-flag", Folder2: "ic:round-folder", Gallery: "ic:round-photo-library",
  Gift: "ic:round-card-giftcard", Global: "ic:round-public", Grid9: "ic:round-apps",
  HambergerMenu: "ic:round-menu", Heart: "ic:round-favorite", Home2: "ic:round-home",
  House2: "ic:round-home-work", Image: "ic:round-image", Inbox: "ic:round-inbox",
  InfoCircle: "ic:round-info", LandPlot: "ic:round-landscape", Layout: "ic:round-view-module",
  Lightbulb: "ic:round-lightbulb", Like1: "ic:round-thumb-up", LikeShapes: "ic:round-thumb-up-alt",
  Lock1: "ic:round-lock", LogoutCurve: "ic:round-logout", Map1: "ic:round-map",
  MapPin: "ic:round-location-on", MessageEdit: "ic:round-chat", MessageQuestion: "ic:round-help",
  Messages2: "ic:round-chat-bubble", Minus: "ic:round-remove", MoneyRecive: "ic:round-payments",
  MoneySend: "ic:round-paid", Moon: "ic:round-dark-mode", More: "ic:round-more-horiz",
  Notification: "ic:round-notifications", NotificationBing: "ic:round-notifications-active",
  Palette: "ic:round-palette", PanelsTopLeft: "ic:round-view-quilt", People: "ic:round-people",
  Play: "ic:round-play-arrow", Pointer: "ic:round-touch-app", PresentationChart: "ic:round-present-to-all",
  Printer: "ic:round-print", Ranking: "ic:round-account-balance", Ruler: "ic:round-straighten",
  SearchNormal1: "ic:round-search", SearchZoomIn: "ic:round-zoom-in", SearchZoomOut: "ic:round-zoom-out",
  Send2: "ic:round-send", Setting2: "ic:round-settings", Sms: "ic:round-sms", SmsNotification: "ic:round-sms",
  Sparkles: "ic:round-auto-awesome", Square: "ic:round-stop", Star: "ic:round-star", Star1: "ic:round-star",
  Sun: "ic:round-light-mode", Text: "ic:round-text-fields", TickCircle: "ic:round-check-circle",
  Ticket: "ic:round-confirmation-number", TicketDiscount: "ic:round-redeem", Trash: "ic:round-delete",
  User: "ic:round-person", Wallet2: "ic:round-wallet", Warning2: "ic:round-warning",
} as const;

export type IconName = keyof typeof iconMap;

/** Legacy emoji stored in the database → the app's icon name. */
const legacyIcons: Record<string, IconName> = {
  "\u{1f3e2}": "Buildings2", "\u{1f3e1}": "House2", "\u{1f3e0}": "Home2",
  "\u{1f3d9}": "Buildings2", "\u{1f3d8}": "House2", "\u{1f3da}": "House2",
  "\u{1f33e}": "LandPlot", "\u{1f3de}": "LandPlot", "\u{1f333}": "LandPlot",
  "\u{1f69c}": "LandPlot", "\u{1f6cd}": "Building2", "\u{1f3db}": "Ranking",
  "\u{1f3ed}": "Buildings2", "\u{1f4e6}": "Box1", "\u{1f3e8}": "Building2",
  "\u{1f3e5}": "Building2", "\u{1f3d7}": "Building2", "\u{1f17f}": "Car",
  "\u{1f511}": "Lock1", "\u{1f6d2}": "Building2", "\u{1f4bc}": "Buildings2",
  "\u{1f5dd}": "Lock1", "\u{1f3d6}": "House2", "\u{1f6cf}": "BedDouble",
  "\u{1f3d5}": "House2", "\u{1f4dd}": "DocumentText", "\u{1f697}": "Car",
  "\u{1f465}": "People", "\u{1f4cd}": "MapPin", "\u{1f4d0}": "Ruler",
  "\u{1f441}": "Eye", "\u{1f4b0}": "MoneyRecive", "\u{1f4e1}": "Brodcast",
  "\u{1f4c5}": "Calendar1", "\u{1f319}": "Moon", "\u{1f3a8}": "Palette",
  "\u{1f4cc}": "Bookmark2", "\u{1f4ac}": "Messages2", "\u{274c}": "CloseCircle",
  "\u{2705}": "TickCircle", "\u{231b}": "Clock", "\u{1f3af}": "MessageQuestion",
  "\u{1f4ed}": "Inbox", "\u{1f4b3}": "Card", "\u{1f3ab}": "Ticket",
  "\u{1f50d}": "SearchNormal1", "\u{1f5fa}": "Map1", "\u{2699}": "Setting2",
  "\u{1f6ab}": "Warning2", "\u{2728}": "Sparkles", "\u{1f4f1}": "Sms",
  "\u{1f5c2}": "Folder2", "\u{1f45b}": "Wallet2", "\u{1f4a1}": "Lightbulb",
};

export function resolveIconName(value: string | null | undefined, fallback: IconName = "Sparkles"): IconName {
  if (!value) return fallback;
  if (Object.hasOwn(iconMap, value)) return value as IconName;
  const normalized = value.replace(/[\uFE0E\uFE0F]/g, "");
  if (Object.hasOwn(legacyIcons, normalized)) return legacyIcons[normalized];
  const first = String.fromCodePoint(normalized.codePointAt(0) ?? 0);
  return legacyIcons[first] ?? fallback;
}

export type IconProps = {
  name: IconName;
  size?: number | string;
  color?: string;
  variant?: IconVariant;
  className?: string;
  strokeWidth?: number;
};

// Legacy hex colors map to theme tokens so icons follow light/dark mode.
const HEX_TO_TOKEN: Record<string, string> = {
  "#059669": "var(--color-primary)", "#047857": "var(--color-primary)",
  "#10b981": "var(--color-primary)", "#244a35": "var(--color-primary)",
  "#6366f1": "var(--color-info)", "#d97706": "var(--color-warning)",
  "#f59e0b": "var(--color-warning)", "#eab308": "var(--color-warning)",
  "#dc2626": "var(--color-error)", "#e11d48": "var(--color-error)",
  "#64748b": "var(--color-base-content)", "#94a3b8": "var(--color-base-content)",
  "#cbd5e1": "var(--color-base-300)",
};

/** The official icon scale (xs 14 · sm 16 · md 20 · lg 24 · xl 28 · 2xl 32).
 *  Off-scale requests (13, 17, 18, 19, 23, 26…) snap to the nearest step so
 *  every icon sits consistently in its container. Tiny (≤12) and large
 *  decorative (≥36) sizes pass through untouched. */
const ICON_SCALE = [14, 16, 20, 22, 24, 28, 32] as const;
function snapIconSize(size: number | string): number | string {
  if (typeof size !== "number" || size <= 12 || size >= 36) return size;
  return ICON_SCALE.reduce((best, step) => (Math.abs(size - step) < Math.abs(size - best) ? step : best), ICON_SCALE[0]);
}

export function Icon({ name, size = 20, color, className }: IconProps) {
  ensureIcons();
  const iconColor = color ? (HEX_TO_TOKEN[color.toLowerCase()] ?? color) : color;
  return (
    <IconifyIcon
      icon={iconMap[name]}
      width={snapIconSize(size)}
      height={snapIconSize(size)}
      color={iconColor}
      className={`shrink-0 ${className ?? ""}`}
      aria-hidden="true"
    />
  );
}
