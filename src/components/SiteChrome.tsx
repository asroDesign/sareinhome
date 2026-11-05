"use client";

import Link from "next/link";
import { Icon } from "@/components/Icon";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import type { SiteSettings } from "@/lib/settings";

// Panels have their own chrome — don't render the site header/footer on those routes.
const HIDE_PREFIXES = ["/admin", "/dashboard", "/host", "/agency", "/login"];

function useHide() {
  const pathname = usePathname();
  return HIDE_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"));
}

export function SiteHeader({ settings }: { settings: SiteSettings }) {
  if (useHide()) return null;

  return (
    <header className="sticky top-0 z-40 border-b border-[#e8e9e3]/80 bg-[#fdfdfa]/95 shadow-[0_5px_24px_-20px_rgba(23,55,38,.36)] backdrop-blur-xl">
      <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:h-[5rem] lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          {settings.siteLogoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={settings.siteLogoUrl} alt={settings.siteName} className="h-9 w-9 rounded-xl object-cover" />
          ) : (
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-[#244a35] text-white shadow-[0_6px_15px_-7px_rgba(28,70,47,.8)]">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
                <path d="M12 2.1 2 10h3v10h5v-6h4v6h5V10h3z" />
              </svg>
            </span>
          )}
          <div className="leading-tight">
            <div className="text-[17px] font-black tracking-tight text-[#1c3327]">{settings.siteName}</div>
            <div className="mt-0.5 text-[10px] text-[#758078]">{settings.siteTagline}</div>
          </div>
        </Link>

        <nav className="hidden items-center gap-0.5 rounded-2xl bg-[#f4f5f0] p-1 text-[13px] font-semibold text-[#58655b] lg:flex">
          <NavLink href="/properties">آگهی‌ها</NavLink>
          <NavLink href="/map">نقشه</NavLink>
          <NavLink href="/daily">اجاره روزانه</NavLink>
          <NavLink href="/agencies">آژانس‌ها</NavLink>
          <NavLink href="/blog">بلاگ</NavLink>
          <NavLink href="/packages">پکیج‌ها</NavLink>
        </nav>

        <div className="flex items-center gap-2">
          <Link href="/login" aria-label="ورود به حساب" className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 text-slate-700 md:hidden"><Icon name="User" size={18} /></Link>
          <Link
            href="/login"
            className="hidden rounded-xl px-3.5 py-2.5 text-sm font-bold text-[#526056] transition hover:bg-[#f1f3ee] hover:text-[#244a35] md:inline-block"
          >
            ورود / ثبت‌نام
          </Link>
          <Link
            href="/submit"
            className="rounded-xl bg-[#244a35] px-4 py-2.5 text-sm font-bold text-white shadow-[0_7px_18px_-9px_rgba(24,62,42,.8)] transition hover:-translate-y-0.5 hover:bg-[#193c2b] hover:shadow-md"
          >
            ثبت آگهی
          </Link>
        </div>
      </div>
      <nav aria-label="منوی موبایل" className="flex gap-1 overflow-x-auto border-t border-[#eeefe9] px-3 py-1.5 text-xs text-[#526056] lg:hidden"><NavLink href="/properties">آگهی‌ها</NavLink><NavLink href="/daily">اقامت روزانه</NavLink><NavLink href="/map">نقشه</NavLink><NavLink href="/agencies">آژانس‌ها</NavLink></nav>
    </header>
  );
}

function NavLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="shrink-0 rounded-xl px-3 py-2 transition hover:bg-white hover:text-[#244a35]"
    >
      {children}
    </Link>
  );
}

export function SiteFooter({ settings }: { settings: SiteSettings }) {
  if (useHide()) return null;
  const socials = [
    { key: "telegram", url: settings.socialTelegram, label: "Telegram", i: "T" },
    { key: "instagram", url: settings.socialInstagram, label: "Instagram", i: "I" },
    { key: "twitter", url: settings.socialTwitter, label: "Twitter", i: "X" },
    { key: "linkedin", url: settings.socialLinkedin, label: "LinkedIn", i: "L" },
  ].filter((s) => !!s.url);
  return (
    <footer className="border-t border-slate-200 bg-[#112e28] text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 md:grid-cols-4">
        <div>
          <div className="flex items-center gap-2">
            {settings.siteLogoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={settings.siteLogoUrl} alt="" className="h-9 w-9 rounded-xl object-cover" />
            ) : (
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
                  <path d="M12 2.1 2 10h3v10h5v-6h4v6h5V10h3z" />
                </svg>
              </span>
            )}
            <span className="text-lg font-extrabold text-white">{settings.siteName}</span>
          </div>
          <p className="mt-4 text-sm leading-7 text-slate-400">
            {settings.siteDescription}
          </p>
        </div>
        <div>
          <div className="mb-4 font-bold text-white">دسترسی سریع</div>
          <ul className="space-y-2 text-sm">
            <li><Link href="/properties?deal=sale" className="hover:text-white">خرید ملک</Link></li>
            <li><Link href="/properties?deal=rent" className="hover:text-white">اجاره ملک</Link></li>
            <li><Link href="/daily" className="hover:text-white">اجاره روزانه روی نقشه</Link></li>
            <li><Link href="/inquiry" className="hover:text-white">استعلام هوشمند رزرو</Link></li>
            <li><Link href="/agencies" className="hover:text-white">آژانس‌های املاک</Link></li>
            <li><Link href="/packages" className="hover:text-white">پکیج‌های ثبت آگهی</Link></li>
            <li><Link href="/blog" className="hover:text-white">بلاگ</Link></li>
            <li><Link href="/support" className="hover:text-white">پشتیبانی و تیکت</Link></li>
          </ul>
        </div>
        <div>
          <div className="mb-4 font-bold text-white">ابزارها</div>
          <ul className="space-y-2 text-sm">
            <li><Link href="/tools/price-estimator" className="hover:text-white">تخمین قیمت ملک</Link></li>
            <li><Link href="/tools/commission" className="hover:text-white">محاسبه کمیسیون</Link></li>
            <li><Link href="/tools/mortgage" className="hover:text-white">تبدیل رهن و اجاره</Link></li>
            <li><Link href="/host/request" className="hover:text-white">درخواست میزبانی</Link></li>
            <li><Link href="/faq" className="hover:text-white">سوالات متداول</Link></li>
            <li><Link href="/login" className="hover:text-white">ورود به حساب</Link></li>
          </ul>
        </div>
        <div>
          <div className="mb-4 font-bold text-white">تماس با ما</div>
          <ul className="space-y-2 text-sm text-slate-400">
            <li className="flex items-start gap-2"><Icon name="MapPin" size={16} className="mt-0.5 shrink-0" />{settings.siteAddress}</li>
            <li className="flex items-start gap-2"><Icon name="Call" size={16} className="mt-0.5 shrink-0" /><span className="font-num">{settings.sitePhone}</span></li>
            <li className="flex items-start gap-2"><Icon name="Sms" size={16} className="mt-0.5 shrink-0" />{settings.siteEmail}</li>
            <li className="flex items-start gap-2"><Icon name="Clock" size={16} className="mt-0.5 shrink-0" />{settings.siteWorkingHours}</li>
          </ul>
          {socials.length > 0 ? (
            <div className="mt-4 flex gap-2">
              {socials.map((s) => (
                <a key={s.key} href={s.url} target="_blank" rel="noopener noreferrer" title={s.label} className="grid h-9 w-9 place-items-center rounded-lg bg-slate-800 text-slate-400 hover:bg-emerald-600 hover:text-white">
                  <span className="text-xs font-bold">{s.i}</span>
                </a>
              ))}
            </div>
          ) : null}
        </div>
      </div>
      <div className="border-t border-slate-800 bg-slate-950/50 py-4 text-center text-xs text-slate-500">
        © {settings.siteName} — تمامی حقوق محفوظ است
      </div>
    </footer>
  );
}
