"use client";

import {
  Activity, ArrowDown, ArrowLeft, ArrowLeftRight, ArrowRight, ArrowUp, BadgeCheck, BadgePercent, Bath, BedDouble, Bell, Calculator, CarFront,
  BellRing, Bookmark, Box, Building2, CalendarDays, ChartNoAxesCombined,
  CheckCircle2, CircleX, ClipboardList, Clock, Copy, CreditCard, Crown, Eye, EyeOff,
  Compass, FileCheck2, FileText, Flag, Folder, Gift, Globe2, HandCoins, Heart, Home, House, Info, LandPlot, Landmark,
  LayoutDashboard, LockKeyhole, LogOut, Map, MapPin, Menu, MessageCircleQuestion,
  MessageSquareText, MessagesSquare, Moon, MoreHorizontal, PanelsTopLeft, Pencil,
  Phone, Play, Printer, Radio, Ruler, Search, Sparkles, Tags, Ticket, Users,
  AlignRight, Code, GalleryVertical, LayoutGrid, Minus, MousePointer2, Presentation, Square, Type,
  SearchCheck, SearchX, Send, Settings, ShieldAlert, SquarePlus, Sun,
  Star, ThumbsDown, ThumbsUp, Trash2, User, Wallet, WalletCards, XSquare, Inbox, Lightbulb, Palette,
  type LucideIcon,
} from "lucide-react";

export type IconVariant = "Linear" | "Outline" | "Broken" | "Bold" | "Bulk" | "TwoTone";

const iconMap = {
  Activity, Add: SquarePlus, AddSquare: SquarePlus, ArrowDown2: ArrowDown, ArrowLeftRight, Calculator,
  ArrowLeft2: ArrowLeft, ArrowRight2: ArrowRight, ArrowUp2: ArrowUp,
  BadgeCheck, Bath, BedDouble, Bookmark2: Bookmark, Box1: Box, Brodcast: Radio, Building2, Buildings2: Building2,
  Calendar: CalendarDays, Calendar1: CalendarDays, Call: Phone, Card: CreditCard,
  Category: Tags, Category2: PanelsTopLeft, Chart: ChartNoAxesCombined,
  ChartSquare: ChartNoAxesCombined, ClipboardText: ClipboardList,
  Clock, CloseCircle: CircleX, CloseSquare: XSquare, Compass, Copy, Crown1: Crown,
  Dislike: ThumbsDown,
  DocumentText: FileText, DocumentText1: FileText, Edit2: Pencil, FileCheck2,
  Element3: LayoutDashboard, EmptyWallet: WalletCards,
  EyeSlash: EyeOff, Eye, Flag, Gift, Inbox, Lightbulb, Palette,
  Folder2: Folder, Global: Globe2, HambergerMenu: Menu, Heart, Home2: Home, Image: PanelsTopLeft,
  House2: House, InfoCircle: Info, LikeShapes: ThumbsUp, Lock1: LockKeyhole,
  LandPlot, LogoutCurve: LogOut, Map1: Map, MapPin, MessageQuestion: MessageCircleQuestion,
  Like1: ThumbsUp, MessageEdit: MessageSquareText, Messages2: MessagesSquare,
  MoneyRecive: HandCoins, MoneySend: Wallet, Moon, More: MoreHorizontal,
  Notification: Bell, NotificationBing: BellRing, PanelsTopLeft, People: Users, Play, Printer,
  Ranking: Landmark, Ruler, SearchNormal1: Search, SearchZoomIn: SearchCheck, Sparkles,
  SearchZoomOut: SearchX, Send2: Send, Setting2: Settings, Sms: MessagesSquare,
  SmsNotification: BellRing, Star1: Star, Ticket, TicketDiscount: BadgePercent,
  TickCircle: CheckCircle2, Trash: Trash2, User, Wallet2: Wallet, Car: CarFront,
  Warning2: ShieldAlert, Sun,
  // Page-builder widget icons
  Layout: LayoutDashboard, Text: Type, AlignRight, Pointer: MousePointer2,
  Minus, Square, PresentationChart: Presentation, Gallery: GalleryVertical,
  Grid9: LayoutGrid, Code, Star, Document: FileText,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof iconMap;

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

export function Icon({ name, size = 20, color, variant = "Linear", className, strokeWidth }: IconProps) {
  const Comp = iconMap[name];
  const filled = variant === "Bold" || variant === "Bulk";
  const iconColor = color ? (HEX_TO_TOKEN[color.toLowerCase()] ?? color) : color;
  return (
    <Comp
      size={size}
      color={iconColor}
      className={className}
      strokeWidth={strokeWidth ?? (filled ? 2.5 : 2)}
      fill={filled ? "currentColor" : "none"}
      aria-hidden="true"
    />
  );
}
