"use client";

/**
 * Unified panel shell (Sneat-style): fixed light sidebar on the right
 * (RTL), grouped navigation with a tinted active pill, sticky topbar with
 * the user menu, and a slide-over drawer on mobile. Admin, user, host and
 * agency panels all render through this component.
 */
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Icon, type IconProps } from "@/components/Icon";
import ThemeToggle from "@/components/ThemeToggle";

export type ShellNavItem = {
  href: string;
  label: string;
  icon: IconProps["name"];
  badge?: number;
};

export type ShellNavGroup = {
  title?: string;
  items: ShellNavItem[];
};

export default function AppShell({
  user, title, subtitle, groups, children, homeHref = "/",
}: {
  user: { name: string; phone: string; avatarUrl: string | null; role: string };
  title: string;
  subtitle?: string;
  groups: ShellNavGroup[];
  children: ReactNode;
  homeHref?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const isActive = (href: string) =>
    pathname === href || (href !== homeHref && href !== "/" && pathname.startsWith(href + "/"));

  const sidebar = (
    <div className="flex h-full flex-col bg-neutral text-neutral-content">
      <div className="flex items-center gap-2.5 border-b border-white/10 px-5 py-4">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-content shadow">
          <Icon name="Home2" size={20} variant="Bold" color="white" />
        </span>
        <div className="min-w-0 leading-tight">
          <div className="truncate text-sm font-extrabold text-white">املاک‌یاب</div>
          <div className="text-[11px] text-neutral-content/60">{title}</div>
        </div>
      </div>

      <div className="mx-4 mt-4 flex items-center gap-3 rounded-xl bg-white/5 px-3 py-3 ring-1 ring-white/10">
        <div className="avatar avatar-placeholder shrink-0">
          <div className="grid h-10 w-10 place-items-center rounded-full bg-primary text-sm font-bold text-primary-content">
            {user.name?.[0] ?? "؟"}
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-xs font-bold text-white">{user.name}</div>
          <div className="mt-0.5 truncate text-[10px] text-neutral-content/60 font-num" dir="ltr">{user.phone}</div>
        </div>
        <button onClick={logout} title="خروج" aria-label="خروج از حساب" className="btn btn-ghost btn-square btn-sm !text-neutral-content/70 hover:!bg-white/10 hover:!text-white">
          <Icon name="LogoutCurve" size={16} color="currentColor" />
        </button>
      </div>

      <nav aria-label={`منوی ${title}`} className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="menu menu-vertical w-full gap-1 !p-0">
          {groups.map((g, gi) => (
            <div key={g.title ?? `g${gi}`}>
              {g.title ? (
                <li className="menu-title !px-3 !pt-4 first:!pt-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-content/65">{g.title}</span>
                </li>
              ) : null}
              {g.items.map((n) => {
                const active = isActive(n.href);
                return (
                  <li key={n.href}>
                    <Link
                      href={n.href}
                      onClick={() => setOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={
                        active
                          ? "!bg-primary !text-primary-content shadow"
                          : "!text-neutral-content/75 hover:!bg-white/10 hover:!text-white"
                      }
                    >
                      <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg ${active ? "bg-primary-content/15" : "bg-white/10"}`}>
                        <Icon name={n.icon} size={22} variant={active ? "Bold" : "Linear"} color={active ? "currentColor" : "currentColor"} />
                      </span>
                      <span className="flex-1 text-[13px]">{n.label}</span>
                      {n.badge ? (
                        <span className="badge badge-error badge-sm !text-white font-num">{n.badge > 99 ? "۹۹+" : n.badge}</span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </div>
          ))}
        </ul>
      </nav>

      <div className="border-t border-white/10 px-4 py-3">
        <Link href={homeHref} className="flex items-center gap-2 rounded-lg px-2 py-2 text-xs text-neutral-content/60 transition hover:bg-white/5 hover:text-white">
          <Icon name="Global" size={14} color="currentColor" /> بازگشت به سایت
        </Link>
        <p className="px-2 pt-2 text-[10px] text-neutral-content/65">نسخه ۱٫۰ — املاک‌یاب</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-base-200">
      {/* Desktop sidebar (fixed, right side in RTL) */}
      <aside className="fixed inset-y-0 right-0 z-40 hidden w-72 lg:block">{sidebar}</aside>

      {/* Mobile drawer */}
      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button aria-label="بستن منو" onClick={() => setOpen(false)} className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
          <aside className="absolute inset-y-0 right-0 w-72 max-w-[85vw] shadow-2xl">{sidebar}</aside>
        </div>
      ) : null}

      <div className="lg:pr-72">
        {/* Topbar */}
        <div className="sticky top-0 z-30 border-b border-base-300 bg-base-100/95 backdrop-blur">
          <div className="navbar min-h-16 gap-2 px-3 sm:px-5">
            <button onClick={() => setOpen(true)} aria-label="باز کردن منو" className="btn btn-ghost btn-square lg:hidden">
              <Icon name="HambergerMenu" size={20} />
            </button>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-extrabold text-base-content sm:text-base">{title}</div>
              {subtitle ? <div className="truncate text-[11px] text-base-content/65">{subtitle}</div> : null}
            </div>
            <div className="hidden items-center gap-1 text-xs text-base-content/65 md:flex">
              <Icon name="Calendar1" size={15} />
              <span className="font-num">
                {new Intl.DateTimeFormat("fa-IR", { weekday: "long", day: "numeric", month: "long" }).format(new Date())}
              </span>
            </div>
            <ThemeToggle />
            <div className="dropdown dropdown-end">
              <button tabIndex={0} role="button" aria-label="حساب کاربری" className="btn btn-ghost btn-circle avatar avatar-placeholder">
                <div className="grid h-10 w-10 place-items-center rounded-full bg-primary text-sm font-bold text-primary-content">
                  {user.name?.[0] ?? "؟"}
                </div>
              </button>
              <ul tabIndex={0} className="dropdown-content menu z-50 w-52 rounded-xl border border-base-300 bg-base-100 p-2 shadow-xl">
                <li className="menu-title !px-3 !py-2">
                  <span className="block">
                    <span className="block text-xs font-bold text-base-content">{user.name}</span>
                    <span className="block text-[11px] text-base-content/65 font-num" dir="ltr">{user.phone}</span>
                  </span>
                </li>
                <li><Link href={homeHref}><Icon name="Global" size={15} /> بازگشت به سایت</Link></li>
                <li><button onClick={logout}><Icon name="LogoutCurve" size={15} /> خروج از حساب</button></li>
              </ul>
            </div>
          </div>
        </div>

        <main className="mx-auto w-full max-w-[1440px] px-3 py-4 sm:px-5 sm:py-6 lg:px-7 lg:py-7">{children}</main>
      </div>
    </div>
  );
}
