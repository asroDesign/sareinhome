"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Fragment, useState, type ReactNode } from "react";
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
    <div className="min-h-screen bg-base-200/70">
      {/* Mobile top bar */}
      <div className="navbar sticky top-0 z-40 min-h-14 border-b border-base-300 bg-base-100/95 px-3 shadow-sm backdrop-blur lg:hidden">
        <button onClick={() => setOpen(!open)} aria-label={open ? "بستن منو" : "باز کردن منو"} className="btn btn-ghost btn-square btn-sm">
          <Icon name={open ? "CloseSquare" : "HambergerMenu"} size={18} />
        </button>
        <div className="flex-1 text-center text-sm font-extrabold text-base-content">پنل مدیریت</div>
        <div className="avatar placeholder"><div className="grid h-9 w-9 place-items-center rounded-full bg-primary text-xs font-bold text-primary-content">{user.name[0]}</div></div>
      </div>

      <div className="mx-auto grid max-w-[1500px] gap-4 px-3 py-4 sm:px-5 sm:py-6 lg:grid-cols-[280px_1fr] lg:gap-6">
        <aside className={`${open ? "block" : "hidden"} lg:sticky lg:top-6 lg:block lg:self-start`}>
          <div className="card rounded-box border border-base-300 bg-base-100 shadow-sm">
            <div className="card-body gap-0 p-3 sm:p-4">
            <Link href="/" className="mb-4 flex items-center gap-2 px-2">
              <span className="grid h-10 w-10 place-items-center rounded-2xl bg-primary text-primary-content shadow-sm">
                <Icon name="Home2" size={20} variant="Bold" color="white" />
              </span>
              <div>
                <div className="text-sm font-extrabold text-base-content">املاک‌یاب</div>
                <div className="text-[10px] text-base-content/60">پنل مدیریت</div>
              </div>
            </Link>

            <div className="card card-compact mb-4 rounded-2xl bg-neutral text-neutral-content shadow-sm">
              <div className="card-body flex-row items-center gap-3 p-3">
              <div className="avatar placeholder"><div className="grid h-10 w-10 place-items-center rounded-full bg-primary text-sm font-bold text-primary-content">
                {user.name[0]}
              </div></div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-bold">{user.name}</div>
                <div className="mt-0.5 truncate text-[10px] text-white/70 font-num">{user.phone}</div>
              </div>
              <button onClick={logout} title="خروج" aria-label="خروج از حساب" className="btn btn-ghost btn-square btn-sm text-white/80 hover:bg-white/15 hover:text-white">
                <Icon name="LogoutCurve" size={16} color="currentColor" />
              </button>
              </div>
            </div>

            <nav aria-label="منوی پنل مدیریت" className="max-h-[75vh] overflow-y-auto">
              <ul className="menu menu-sm w-full gap-0.5 p-0">
              {(["main", "content", "daily", "seo", "business", "support", "settings"] as const).map((g) => (
                <Fragment key={g}>
                  {GROUP_TITLES[g] ? (
                    <li className="menu-title px-3 pt-3 text-[10px] font-bold uppercase tracking-wider text-base-content/45"><span>{GROUP_TITLES[g]}</span></li>
                  ) : null}
                  {grouped[g].map((n) => {
                    const active = pathname === n.href || (n.href !== "/admin" && pathname.startsWith(n.href + "/"));
                    return (
                      <li key={n.href}>
                        <Link
                          href={n.href}
                          onClick={() => setOpen(false)}
                          aria-current={active ? "page" : undefined}
                          className={active ? "menu-active bg-primary text-primary-content shadow-sm" : "text-base-content/75 hover:bg-base-200"}
                        >
                          <span className={`grid h-7 w-7 place-items-center rounded-lg ${active ? "bg-primary-content/15" : "bg-base-200"}`}>
                            <Icon name={n.icon} size={16} variant={active ? "Bold" : "Linear"} color={active ? "currentColor" : "#526056"} />
                          </span>
                          <span className="flex-1">{n.label}</span>
                        </Link>
                      </li>
                    );
                  })}
                </Fragment>
              ))}
              </ul>
            </nav>

            <div className="mt-3 border-t border-base-300 pt-3 text-center text-[10px] text-base-content/45">
              نسخه ۱٫۰ — املاک‌یاب
            </div>
            </div>
          </div>
        </aside>

        <div className="min-w-0">
          <div className="card rounded-box border border-base-300 bg-base-100 shadow-sm">
            <div className="card-body min-w-0 p-4 sm:p-6 lg:p-7">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
