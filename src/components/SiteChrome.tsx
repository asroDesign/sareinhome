"use client";

import Link from "next/link";
import { Icon } from "@/components/Icon";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import type { SiteSettings } from "@/lib/settings";
import ThemeToggle from "@/components/ThemeToggle";

// Panels have their own chrome — don't render the site header/footer on those routes.
const HIDE_PREFIXES = ["/admin", "/dashboard", "/host", "/agency", "/login"];

function useHide() {
  const pathname = usePathname();
  return HIDE_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"));
}

const NAV = [
  { href: "/properties", label: "آگهی‌ها" },
  { href: "/map", label: "نقشه" },
  { href: "/daily", label: "اجاره روزانه" },
  { href: "/agencies", label: "آژانس‌ها" },
  { href: "/blog", label: "بلاگ" },
  { href: "/packages", label: "پکیج‌ها" },
];

export function SiteHeader({ settings }: { settings: SiteSettings }) {
  if (useHide()) return null;
  return (
    <header className="sticky top-0 z-40 border-b border-base-300 bg-base-100/95 backdrop-blur-xl">
      <div className="navbar mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="dropdown lg:hidden">
          <button tabIndex={0} role="button" aria-label="منو" className="btn btn-ghost btn-square">
            <Icon name="HambergerMenu" size={22} />
          </button>
          <ul tabIndex={0} className="menu dropdown-content z-50 mt-2 w-56 rounded-box border border-base-300 bg-base-100 p-2 shadow-xl">
            {NAV.map((n) => <li key={n.href}><Link href={n.href}>{n.label}</Link></li>)}
            <li><Link href="/login">ورود / ثبت‌نام</Link></li>
          </ul>
        </div>

        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          {settings.siteLogoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={settings.siteLogoUrl} alt={settings.siteName} className="h-9 w-9 rounded-field object-cover" />
          ) : (
            <span className="grid h-10 w-10 place-items-center rounded-box bg-primary text-primary-content shadow">
              <Icon name="Home2" size={20} color="white" />
            </span>
          )}
          <span className="leading-tight">
            <span className="block text-lg font-semibold tracking-tight text-base-content">{settings.siteName}</span>
            <span className="mt-0.5 hidden text-2xs text-base-content/60 sm:block">{settings.siteTagline}</span>
          </span>
        </Link>

        <nav aria-label="منوی اصلی" className="mx-auto hidden items-center gap-1 lg:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="btn btn-ghost btn-sm !text-sm font-semibold !text-base-content/70 hover:!text-primary">
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="ms-auto flex items-center gap-2">
          <ThemeToggle />
          <Link href="/login" className="btn btn-ghost btn-sm hidden !text-sm font-medium !text-base-content/70 hover:!text-primary md:inline-flex">
            ورود / ثبت‌نام
          </Link>
          <Link href="/submit" className="btn btn-primary btn-sm gap-1.5 !text-sm font-medium">
            <Icon name="AddSquare" size={16} /> ثبت آگهی
          </Link>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter({ settings }: { settings: SiteSettings }) {
  if (useHide()) return null;
  const socials = [
    { key: "telegram", url: settings.socialTelegram, label: "Telegram", icon: "Telegram" as const },
    { key: "instagram", url: settings.socialInstagram, label: "Instagram", icon: "Instagram" as const },
    { key: "twitter", url: settings.socialTwitter, label: "Twitter", icon: "Twitter" as const },
    { key: "linkedin", url: settings.socialLinkedin, label: "LinkedIn", icon: "Linkedin" as const },
  ].filter((s) => !!s.url);
  const quick: [string, string][] = [
    ["خرید ملک", "/properties?deal=sale"], ["اجاره ملک", "/properties?deal=rent"],
    ["اجاره روزانه روی نقشه", "/daily"], ["استعلام هوشمند رزرو", "/inquiry"],
    ["آژانس‌های املاک", "/agencies"], ["پکیج‌های ثبت آگهی", "/packages"],
    ["بلاگ", "/blog"], ["پشتیبانی و تیکت", "/support"],
  ];
  const tools: [string, string][] = [
    ["تخمین قیمت ملک", "/tools/price-estimator"], ["محاسبه کمیسیون", "/tools/commission"],
    ["تبدیل رهن و اجاره", "/tools/mortgage"], ["درخواست میزبانی", "/host/request"],
    ["سوالات متداول", "/faq"], ["ورود به حساب", "/login"],
  ];
  return (
    <footer className="bg-neutral text-neutral-content/70">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4 lg:px-8">
        <div>
          <div className="flex items-center gap-2">
            {settings.siteLogoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={settings.siteLogoUrl} alt="" className="h-9 w-9 rounded-field object-cover" />
            ) : (
              <span className="grid h-9 w-9 place-items-center rounded-field bg-primary text-primary-content">
                <Icon name="Home2" size={18} color="white" />
              </span>
            )}
            <span className="text-lg font-semibold text-white">{settings.siteName}</span>
          </div>
          <p className="mt-4 text-sm leading-7 text-neutral-content/60">{settings.siteDescription}</p>
        </div>
        <FooterLinks title="دسترسی سریع" links={quick} />
        <FooterLinks title="ابزارها" links={tools} />
        <div>
          <div className="mb-4 font-medium text-white">تماس با ما</div>
          <ul className="space-y-3 text-sm text-neutral-content/60">
            <li className="flex items-start gap-2"><Icon name="MapPin" size={16} className="mt-0.5 shrink-0" />{settings.siteAddress}</li>
            <li className="flex items-start gap-2"><Icon name="Call" size={16} className="mt-0.5 shrink-0" /><span className="font-num">{settings.sitePhone}</span></li>
            <li className="flex items-start gap-2"><Icon name="Sms" size={16} className="mt-0.5 shrink-0" />{settings.siteEmail}</li>
            <li className="flex items-start gap-2"><Icon name="Clock" size={16} className="mt-0.5 shrink-0" />{settings.siteWorkingHours}</li>
          </ul>
          {socials.length > 0 ? (
            <div className="mt-4 flex gap-2">
              {socials.map((s) => (
                <a key={s.key} href={s.url} target="_blank" rel="noopener noreferrer" aria-label={s.label}
                   className="btn btn-circle btn-sm border border-white/10 bg-white/5 text-neutral-content/70 hover:bg-primary hover:text-primary-content">
                  <Icon name={s.icon} size={18} />
                </a>
              ))}
            </div>
          ) : null}
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-neutral-content/65">
        © {settings.siteName} — تمامی حقوق محفوظ است
      </div>
    </footer>
  );
}

function FooterLinks({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <div className="mb-4 font-medium text-white">{title}</div>
      <ul className="space-y-2 text-sm">
        {links.map(([label, href]) => (
          <li key={href}><Link href={href} className="transition hover:text-white">{label}</Link></li>
        ))}
      </ul>
    </div>
  );
}
