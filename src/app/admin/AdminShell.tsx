"use client";

import AppShell, { type ShellNavGroup, type ShellNavItem } from "@/components/AppShell";
import type { ReactNode } from "react";

type NavItem = ShellNavItem & { group: string };

const NAV: NavItem[] = [
  { href: "/admin", label: "داشبورد", icon: "Category", group: "main" },

  { href: "/admin/properties", label: "آگهی‌ها", icon: "House2", group: "content" },
  { href: "/admin/categories", label: "دسته‌بندی‌ها", icon: "Category2", group: "content" },
  { href: "/admin/features", label: "امکانات", icon: "Star1", group: "content" },
  { href: "/admin/locations", label: "شهرها و مناطق", icon: "Map1", group: "content" },
  { href: "/admin/agencies", label: "آژانس‌ها", icon: "Buildings2", group: "content" },
  { href: "/admin/users", label: "کاربران", icon: "People", group: "content" },

  { href: "/admin/daily-listings", label: "اقامتگاه‌های روزانه", icon: "Home2", group: "daily" },
  { href: "/admin/bookings", label: "رزروها", icon: "Calendar1", group: "daily" },
  { href: "/admin/inquiries", label: "استعلام‌های هوشمند", icon: "MessageQuestion", group: "daily" },
  { href: "/admin/inquiries-monitor", label: "مانیتور زنده استعلام", icon: "Activity", group: "daily" },
  { href: "/admin/host-requests", label: "درخواست میزبانی", icon: "AddSquare", group: "daily" },
  { href: "/admin/hosts", label: "پرونده میزبانان", icon: "People", group: "daily" },
  { href: "/admin/host-payouts", label: "تسویه میزبانان", icon: "MoneyRecive", group: "daily" },
  { href: "/admin/accounting", label: "حسابداری مالی", icon: "Chart", group: "business" },

  { href: "/admin/blog", label: "بلاگ", icon: "DocumentText", group: "seo" },
  { href: "/admin/home-builder", label: "صفحه‌ساز خانه", icon: "Element3", group: "seo" },
  { href: "/admin/faqs", label: "سوالات متداول", icon: "MessageQuestion", group: "seo" },
  { href: "/admin/seo", label: "سئو و آنالیز", icon: "SearchNormal1", group: "seo" },

  { href: "/admin/packages", label: "پکیج‌ها", icon: "Box1", group: "business" },
  { href: "/admin/discounts", label: "کدهای تخفیف", icon: "TicketDiscount", group: "business" },
  { href: "/admin/orders", label: "سفارشات پرداخت", icon: "Card", group: "business" },
  { href: "/admin/wallet", label: "کیف پول کاربران", icon: "Wallet2", group: "business" },

  { href: "/admin/chat", label: "چت‌ها", icon: "Messages2", group: "support" },
  { href: "/admin/tickets", label: "تیکت‌های پشتیبانی", icon: "Ticket", group: "support" },
  { href: "/admin/reports", label: "گزارش تخلف", icon: "Flag", group: "support" },
  { href: "/admin/sms", label: "لاگ پیامک", icon: "Sms", group: "support" },
  { href: "/admin/sms-templates", label: "قالب‌های پیامک", icon: "MessageEdit", group: "support" },

  { href: "/admin/banned-words", label: "فیلتر کلمات", icon: "CloseCircle", group: "settings" },
  { href: "/admin/settings", label: "تنظیمات عمومی", icon: "Setting2", group: "settings" },
];

const GROUP_ORDER: { key: string; title?: string }[] = [
  { key: "main" },
  { key: "content", title: "محتوا" },
  { key: "daily", title: "اجاره روزانه" },
  { key: "seo", title: "سئو و بازاریابی" },
  { key: "business", title: "تجاری و مالی" },
  { key: "support", title: "پشتیبانی" },
  { key: "settings", title: "تنظیمات" },
];

export default function AdminShell({
  user, children,
}: {
  user: { name: string; phone: string; avatarUrl: string | null; role: string };
  children: ReactNode;
}) {
  const groups: ShellNavGroup[] = GROUP_ORDER.map((g) => ({
    title: g.title,
    items: NAV.filter((n) => n.group === g.key).map(({ group: _g, ...rest }) => rest),
  }));
  return (
    <AppShell user={user} title="پنل مدیریت" subtitle="مرکز کنترل سامانه" groups={groups}>
      {children}
    </AppShell>
  );
}
