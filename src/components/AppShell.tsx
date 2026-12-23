"use client";

/**
 * Unified panel shell — Sneat vertical layout, mirrored for RTL:
 * 260px white menu, detached 64px navbar with quick search, 24px gutters.
 * Admin, user, host and agency panels all render through this component.
 */
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { Icon, type IconProps } from "@/components/Icon";
import ThemeToggle from "@/components/ThemeToggle";
import { toFa } from "@/lib/format";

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

type ShellUser = { name: string; phone: string; avatarUrl: string | null; role: string };

export default function AppShell({
  user, title, subtitle, groups, children, homeHref = "/",
}: {
  user: ShellUser;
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

  // Only the most specific match is active ("/admin" must not light up on "/admin/users").
  const items = useMemo(() => groups.flatMap((g) => g.items), [groups]);
  const activeHref = items
    .filter((n) => pathname === n.href || pathname.startsWith(`${n.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  const sidebar = (
    <div className="flex h-full flex-col bg-base-100">
      <Link href={homeHref} className="flex h-16 shrink-0 items-center gap-2.5 px-8">
        <span className="grid size-8.5 shrink-0 place-items-center rounded-field bg-primary text-primary-content">
          <Icon name="Home2" size={22} />
        </span>
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-lg font-semibold text-base-content">املاک‌یاب</span>
          <span className="block text-2xs text-base-content/55">{title}</span>
        </span>
      </Link>

      <nav aria-label={`منوی ${title}`} className="flex-1 overflow-y-auto overflow-x-hidden pb-6 pt-1">
        {groups.map((g, gi) => (
          <section key={g.title ?? `g${gi}`}>
            {g.title ? <h2 className="menu-rule mb-1 mt-4 px-8 py-2 text-xs text-base-content/50">{g.title}</h2> : null}
            <ul className="space-y-0.75">
              {g.items.map((n) => {
                const active = n.href === activeHref;
                return (
                  <li key={n.href} className="px-4">
                    <Link
                      href={n.href}
                      onClick={() => setOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={`flex h-10.5 items-center gap-2 rounded-field px-3.75 text-base transition-colors ${
                        active
                          ? "menu-active-mark bg-primary/16 text-primary"
                          : "text-base-content hover:bg-base-content/6"
                      }`}
                    >
                      <Icon name={n.icon} size={22} />
                      <span className="flex-1 truncate">{n.label}</span>
                      {n.badge ? <span className="badge badge-error badge-sm rounded-full font-num">{n.badge > 99 ? "۹۹+" : toFa(n.badge)}</span> : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen bg-base-200 text-base-content/85">
      <aside className="fixed inset-y-0 right-0 z-40 hidden w-65 shadow-sm lg:block print:hidden">{sidebar}</aside>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button aria-label="بستن منو" onClick={() => setOpen(false)} className="absolute inset-0 bg-[#22303e]/50" />
          <aside className="absolute inset-y-0 right-0 w-65 max-w-[85vw] shadow-xl">{sidebar}</aside>
        </div>
      ) : null}

      <div className="lg:pr-65 print:pr-0">
        <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6.5">
          <header className="sticky top-0 z-30 bg-base-200/85 pt-4 backdrop-blur-sm print:hidden">
            <div className="flex h-16 items-center gap-2 rounded-box bg-base-100 px-4 shadow-sm sm:px-6">
              <button onClick={() => setOpen(true)} aria-label="باز کردن منو" className="btn btn-ghost btn-square btn-sm -ms-1 lg:hidden">
                <Icon name="HambergerMenu" size={24} />
              </button>
              <QuickSearch items={items} />
              {subtitle ? <span className="hidden ds-small text-base-content/55 xl:block">{subtitle}</span> : null}
              <span className="hidden items-center gap-1.5 px-2 ds-small text-base-content/70 md:flex" suppressHydrationWarning>
                <Icon name="Calendar1" size={18} />
                {new Intl.DateTimeFormat("fa-IR", { weekday: "long", day: "numeric", month: "long" }).format(new Date())}
              </span>
              <ThemeToggle className="btn-circle" />
              <UserMenu user={user} homeHref={homeHref} onLogout={logout} />
            </div>
          </header>

          <main className="py-6">{children}</main>
        </div>
      </div>
    </div>
  );
}

/** Navbar search: filters the panel menu and jumps to the chosen page. */
function QuickSearch({ items }: { items: ShellNavItem[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const term = query.trim();
  const results = term ? items.filter((n) => n.label.includes(term)).slice(0, 7) : [];

  const go = (href: string) => {
    setQuery("");
    inputRef.current?.blur();
    router.push(href);
  };

  return (
    <div className="relative flex min-w-0 flex-1 items-center gap-2">
      <Icon name="SearchNormal1" size={22} className="text-base-content/80" />
      <input
        ref={inputRef}
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && results[0]) go(results[0].href);
          if (e.key === "Escape") setQuery("");
        }}
        placeholder="جستجو در منو..."
        aria-label="جستجو در منو"
        className="h-9 w-full min-w-0 bg-transparent text-base text-base-content outline-none placeholder:text-base-content/45"
      />
      {term ? (
        <ul className="menu dropdown-content absolute right-0 top-full z-50 mt-4 w-72 bg-base-100">
          {results.map((n) => (
            <li key={n.href}>
              <button type="button" onClick={() => go(n.href)}><Icon name={n.icon} size={20} /> {n.label}</button>
            </li>
          ))}
          {results.length === 0 ? <li className="px-5 py-2 ds-small text-base-content/60">صفحه‌ای با این نام پیدا نشد.</li> : null}
        </ul>
      ) : null}
    </div>
  );
}

function Avatar({ user }: { user: ShellUser }) {
  return (
    <span className="relative block size-9.5 shrink-0">
      <span className="grid size-full place-items-center overflow-hidden rounded-full bg-primary/16 text-base font-medium text-primary">
        {user.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.avatarUrl} alt="" className="size-full object-cover" />
        ) : (user.name?.[0] ?? "؟")}
      </span>
      <span className="absolute bottom-0 left-0 size-2.5 rounded-full bg-success ring-2 ring-base-100" aria-hidden="true" />
    </span>
  );
}

function UserMenu({ user, homeHref, onLogout }: { user: ShellUser; homeHref: string; onLogout: () => void }) {
  return (
    <div className="dropdown dropdown-end">
      <button tabIndex={0} aria-label="حساب کاربری" className="block cursor-pointer rounded-full"><Avatar user={user} /></button>
      <ul tabIndex={0} className="menu dropdown-content z-50 mt-3 w-60 bg-base-100">
        <li className="pointer-events-none mb-2 border-b border-base-300 pb-2">
          <span className="flex items-center gap-3 px-5 py-2">
            <Avatar user={user} />
            <span className="min-w-0">
              <span className="block truncate text-base text-base-content">{user.name}</span>
              <span className="block text-right ds-small font-num text-base-content/60" dir="ltr">{toFa(user.phone)}</span>
            </span>
          </span>
        </li>
        <li><Link href={homeHref}><Icon name="Global" size={20} /> بازگشت به سایت</Link></li>
        <li><button onClick={onLogout}><Icon name="LogoutCurve" size={20} /> خروج از حساب</button></li>
      </ul>
    </div>
  );
}
