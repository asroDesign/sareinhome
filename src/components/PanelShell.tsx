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
    <div className="min-h-screen bg-slate-100/60">
      {/* Mobile top bar */}
      <div className="sticky top-0 z-40 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
        <button onClick={() => setOpen(!open)} className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200">
          <Icon name="HambergerMenu" size={18} />
        </button>
        <div className="font-extrabold text-slate-900">{title}</div>
        <div className="grid h-9 w-9 place-items-center rounded-full bg-emerald-600 text-xs font-bold text-white">{user.name[0]}</div>
      </div>

      <div className="mx-auto grid max-w-[1400px] gap-6 px-4 py-6 lg:grid-cols-[260px_1fr]">
        <aside className={`${open ? "block" : "hidden"} lg:sticky lg:top-6 lg:block lg:self-start`}>
          <div className="rounded-3xl border border-slate-200 bg-white/80 p-4 shadow-sm backdrop-blur">
            <Link href="/" className="mb-4 flex items-center gap-2 px-2">
              <span className={`grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br ${accent} text-white shadow-sm`}>
                <Icon name="Home2" size={20} variant="Bold" color="white" />
              </span>
              <div>
                <div className="text-sm font-extrabold text-slate-900">املاک‌یاب</div>
                <div className="text-[10px] text-slate-500">{title}</div>
              </div>
            </Link>

            <div className="mb-3 flex items-center gap-3 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 p-3 text-white">
              <div className={`grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br ${accent} text-sm font-bold`}>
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

            <nav>
              {links.map((n) => {
                const active = pathname === n.href || (n.href !== "/" && pathname.startsWith(n.href + "/"));
                return (
                  <Link
                    key={n.href}
                    href={n.href}
                    onClick={() => setOpen(false)}
                    className={`mb-1 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
                      active
                        ? `bg-gradient-to-l ${accent} font-bold text-white shadow-sm`
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <span className={`grid h-8 w-8 place-items-center rounded-lg ${active ? "bg-white/20" : "bg-slate-100"}`}>
                      <Icon name={n.icon} size={18} variant={active ? "Bold" : "Linear"} color={active ? "white" : "#334155"} />
                    </span>
                    <span className="flex-1">{n.label}</span>
                  </Link>
                );
              })}
              <div className="mt-3 border-t border-slate-100 pt-3">
                <Link href="/" className="flex items-center gap-3 rounded-xl px-3 py-2 text-xs text-slate-500 hover:bg-slate-100">
                  <span className="grid h-6 w-6 place-items-center rounded-md bg-slate-100">
                    <Icon name="Global" size={14} color="#64748b" />
                  </span>
                  بازگشت به سایت
                </Link>
              </div>
            </nav>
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
