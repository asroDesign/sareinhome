"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Icon, type IconProps } from "@/components/Icon";

type NavItem = { href: string; label: string; icon: IconProps["name"]; group: string };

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

const GROUP_TITLES: Record<string, string> = {
  main: "",
  content: "محتوا",
  daily: "اجاره روزانه",
  seo: "سئو و بازاریابی",
  business: "تجاری و مالی",
  support: "پشتیبانی",
  settings: "تنظیمات",
};

export default function AdminShell({
  user, children,
}: {
  user: { name: string; phone: string; avatarUrl: string | null; role: string };
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const grouped: Record<string, NavItem[]> = { main: [], content: [], daily: [], seo: [], business: [], support: [], settings: [] };
  for (const n of NAV) grouped[n.group].push(n);

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-slate-100/60">
      {/* Mobile top bar */}
      <div className="sticky top-0 z-40 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
        <button onClick={() => setOpen(!open)} className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200">
          <Icon name="HambergerMenu" size={18} />
        </button>
        <div className="font-extrabold text-slate-900">پنل مدیریت</div>
        <div className="grid h-9 w-9 place-items-center rounded-full bg-emerald-600 text-xs font-bold text-white">{user.name[0]}</div>
      </div>

      <div className="mx-auto grid max-w-[1500px] gap-6 px-4 py-6 lg:grid-cols-[280px_1fr]">
        <aside className={`${open ? "block" : "hidden"} lg:sticky lg:top-6 lg:block lg:self-start`}>
          <div className="rounded-3xl border border-slate-200 bg-white/80 p-4 shadow-sm backdrop-blur">
            <Link href="/" className="mb-4 flex items-center gap-2 px-2">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
                <Icon name="Home2" size={20} variant="Bold" color="white" />
              </span>
              <div>
                <div className="text-sm font-extrabold text-slate-900">املاک‌یاب</div>
                <div className="text-[10px] text-slate-500">پنل مدیریت</div>
              </div>
            </Link>

            <div className="mb-3 flex items-center gap-3 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 p-3 text-white">
              <div className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 text-sm font-bold">
                {user.name[0]}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-bold">{user.name}</div>
                <div className="mt-0.5 truncate text-[10px] text-white/70 font-num">{user.phone}</div>
              </div>
              <button onClick={logout} title="خروج" className="grid h-8 w-8 place-items-center rounded-lg bg-white/10 text-white/80 hover:bg-white/20">
                <Icon name="LogoutCurve" size={16} color="currentColor" />
              </button>
            </div>

            <nav className="max-h-[75vh] overflow-y-auto pr-1">
              {(["main", "content", "daily", "seo", "business", "support", "settings"] as const).map((g) => (
                <div key={g} className="mb-2">
                  {GROUP_TITLES[g] ? (
                    <div className="mb-1 px-3 pt-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {GROUP_TITLES[g]}
                    </div>
                  ) : null}
                  {grouped[g].map((n) => {
                    const active = pathname === n.href || (n.href !== "/admin" && pathname.startsWith(n.href + "/"));
                    return (
                      <Link
                        key={n.href}
                        href={n.href}
                        onClick={() => setOpen(false)}
                        className={`mb-1 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
                          active
                            ? "bg-gradient-to-l from-emerald-500 to-teal-600 font-bold text-white shadow-sm"
                            : "text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        <span className={`grid h-7 w-7 place-items-center rounded-lg ${active ? "bg-white/20" : "bg-slate-100"}`}>
                          <Icon name={n.icon} size={16} variant={active ? "Bold" : "Linear"} color={active ? "white" : "#334155"} />
                        </span>
                        <span className="flex-1">{n.label}</span>
                      </Link>
                    );
                  })}
                </div>
              ))}
            </nav>

            <div className="mt-2 border-t border-slate-100 pt-3 text-center text-[10px] text-slate-400">
              نسخه ۱٫۰ — املاک‌یاب
            </div>
          </div>
        </aside>

        <div className="min-w-0">
          <div className="rounded-3xl border border-slate-200 bg-white/80 p-6 shadow-sm backdrop-blur">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
