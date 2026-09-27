"use client";

import {
  Activity, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, BadgeCheck, BadgePercent, Bath, BedDouble, Bell,
  BellRing, Bookmark, Box, Building2, CalendarDays, ChartNoAxesCombined,
  CheckCircle2, CircleX, ClipboardList, Clock, Copy, CreditCard, Crown, EyeOff,
  Compass, FileCheck2, FileText, Flag, Folder, Gift, Globe2, HandCoins, Heart, Home, House, Info, LandPlot, Landmark,
  LayoutDashboard, LockKeyhole, LogOut, Map, MapPin, Menu, MessageCircleQuestion,
  MessageSquareText, MessagesSquare, Moon, MoreHorizontal, PanelsTopLeft, Pencil,
  Phone, Play, Printer, Radio, Ruler, Search, Sparkles, Tags, Ticket, Users,
  SearchCheck, SearchX, Send, Settings, ShieldAlert, SquarePlus,
  Star, ThumbsDown, ThumbsUp, Trash2, User, Wallet, WalletCards, XSquare,
  type LucideIcon,
} from "lucide-react";

export type IconVariant = "Linear" | "Outline" | "Broken" | "Bold" | "Bulk" | "TwoTone";

const iconMap = {
  Activity, Add: SquarePlus, AddSquare: SquarePlus, ArrowDown2: ArrowDown,
  ArrowLeft2: ArrowLeft, ArrowRight2: ArrowRight, ArrowUp2: ArrowUp,
  BadgeCheck, Bath, BedDouble, Bookmark2: Bookmark, Box1: Box, Brodcast: Radio, Buildings2: Building2,
  Calendar: CalendarDays, Calendar1: CalendarDays, Call: Phone, Card: CreditCard,
  Category: Tags, Category2: PanelsTopLeft, Chart: ChartNoAxesCombined,
  ChartSquare: ChartNoAxesCombined, ClipboardText: ClipboardList,
  Clock, CloseCircle: CircleX, CloseSquare: XSquare, Compass, Copy, Crown1: Crown,
  Dislike: ThumbsDown,
  DocumentText: FileText, DocumentText1: FileText, Edit2: Pencil, FileCheck2,
  Element3: LayoutDashboard, EmptyWallet: WalletCards, Eye: SearchCheck,
  EyeSlash: EyeOff, Flag, Gift,
  Folder2: Folder, Global: Globe2, HambergerMenu: Menu, Heart, Home2: Home,
  House2: House, InfoCircle: Info, LikeShapes: ThumbsUp, Lock1: LockKeyhole,
  LandPlot, LogoutCurve: LogOut, Map1: Map, MapPin, MessageQuestion: MessageCircleQuestion,
  Like1: ThumbsUp, MessageEdit: MessageSquareText, Messages2: MessagesSquare,
  MoneyRecive: HandCoins, MoneySend: Wallet, Moon, More: MoreHorizontal,
  Notification: Bell, NotificationBing: BellRing, People: Users, Play, Printer,
  Ranking: Landmark, Ruler, SearchNormal1: Search, SearchZoomIn: SearchCheck, Sparkles,
  SearchZoomOut: SearchX, Send2: Send, Setting2: Settings, Sms: MessagesSquare,
  SmsNotification: BellRing, Star1: Star, Ticket, TicketDiscount: BadgePercent,
  TickCircle: CheckCircle2, Trash: Trash2, User, Wallet2: Wallet,
  Warning2: ShieldAlert,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof iconMap;

export type IconProps = {
  name: IconName;
  size?: number | string;
  color?: string;
  variant?: IconVariant;
  className?: string;
  strokeWidth?: number;
};

export function Icon({ name, size = 20, color, variant = "Linear", className, strokeWidth }: IconProps) {
  const Comp = iconMap[name];
  const filled = variant === "Bold" || variant === "Bulk";
  return (
    <Comp
      size={size}
      color={color}
      className={className}
      strokeWidth={strokeWidth ?? (filled ? 2.5 : 2)}
      fill={filled ? "currentColor" : "none"}
      aria-hidden="true"
    />
  );
}
