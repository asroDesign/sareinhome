"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Icon, type IconProps } from "@/components/Icon";

export type NavLink = {
  href: string;
  label: string;
  icon: IconProps["name"];
};

export default function PanelShell({
  user, title, accent, links, children,
}: {
  user: { name: string; phone: string; role: string; avatarUrl: string | null };
  title: string;
  accent: string; // tailwind gradient stops "from-x to-y"
  links: NavLink[];
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-base-200/70">
      {/* Mobile top bar */}
      <div className="navbar sticky top-0 z-40 min-h-14 border-b border-base-300 bg-base-100/95 px-3 shadow-sm backdrop-blur lg:hidden">
        <button onClick={() => setOpen(!open)} aria-label={open ? "بستن منو" : "باز کردن منو"} className="btn btn-ghost btn-square btn-sm">
          <Icon name={open ? "CloseSquare" : "HambergerMenu"} size={18} />
        </button>
        <div className="flex-1 text-center text-sm font-extrabold text-base-content">{title}</div>
        <div className="avatar placeholder"><div className="grid h-9 w-9 place-items-center rounded-full bg-primary text-xs font-bold text-primary-content">{user.name[0]}</div></div>
      </div>

      <div className="mx-auto grid max-w-[1400px] gap-4 px-3 py-4 sm:px-5 sm:py-6 lg:grid-cols-[260px_1fr] lg:gap-6">
        <aside className={`${open ? "block" : "hidden"} lg:sticky lg:top-6 lg:block lg:self-start`}>
          <div className="card rounded-box border border-base-300 bg-base-100 shadow-sm">
            <div className="card-body gap-0 p-3 sm:p-4">
            <Link href="/" className="mb-4 flex items-center gap-2 px-2">
              <span className={`grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br ${accent} text-white shadow-sm`}>
                <Icon name="Home2" size={20} variant="Bold" color="white" />
              </span>
              <div>
                <div className="text-sm font-extrabold text-base-content">املاک‌یاب</div>
                <div className="text-[10px] text-base-content/60">{title}</div>
              </div>
            </Link>

            <div className="card card-compact mb-4 rounded-2xl bg-neutral text-neutral-content shadow-sm">
              <div className="card-body flex-row items-center gap-3 p-3">
              <div className={`avatar placeholder`}><div className={`grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br ${accent} text-sm font-bold text-white`}>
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

            <nav aria-label={`منوی ${title}`}>
              <ul className="menu menu-sm w-full gap-1 p-0">
              {links.map((n) => {
                const active = pathname === n.href || (n.href !== "/" && pathname.startsWith(n.href + "/"));
                return (
                  <li key={n.href}>
                    <Link
                      href={n.href}
                      onClick={() => setOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={active ? "menu-active bg-primary text-primary-content shadow-sm" : "text-base-content/75 hover:bg-base-200"}
                    >
                      <span className={`grid h-8 w-8 place-items-center rounded-xl ${active ? "bg-primary-content/15" : "bg-base-200"}`}>
                        <Icon name={n.icon} size={18} variant={active ? "Bold" : "Linear"} color={active ? "currentColor" : "#526056"} />
                      </span>
                      <span className="flex-1">{n.label}</span>
                    </Link>
                  </li>
                );
              })}
                <li className="mt-2 border-t border-base-300 pt-2">
                <Link href="/" className="text-xs text-base-content/60 hover:bg-base-200">
                  <span className="grid h-7 w-7 place-items-center rounded-lg bg-base-200">
                    <Icon name="Global" size={14} color="#64748b" />
                  </span>
                  بازگشت به سایت
                </Link>
                </li>
              </ul>
            </nav>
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
