/**
 * Shared UI primitives — the single source for cards, stat cards, tables,
 * badges, page headers and empty states across every panel.
 *
 * Styling is DaisyUI + Tailwind only. Dashboards follow the Modernize
 * pattern (stat card with tinted icon, delta badge, white card on a
 * soft grey canvas); forms/list pages follow the Sneat pattern
 * (clean white cards, 16px radius, subtle borders).
 */
import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconProps } from "@/components/Icon";

export type Tone = "primary" | "secondary" | "accent" | "info" | "success" | "warning" | "error" | "neutral";

const toneBox: Record<Tone, string> = {
  primary: "bg-primary/10 text-primary",
  secondary: "bg-secondary/10 text-secondary",
  accent: "bg-accent/15 text-accent",
  info: "bg-info/10 text-info",
  success: "bg-success/10 text-success",
  warning: "bg-warning/15 text-warning",
  error: "bg-error/10 text-error",
  neutral: "bg-neutral/10 text-neutral",
};
const toneBadge: Record<Tone, string> = {
  primary: "badge-primary",
  secondary: "badge-secondary",
  accent: "badge-accent",
  info: "badge-info",
  success: "badge-success",
  warning: "badge-warning",
  error: "badge-error",
  neutral: "badge-ghost",
};

export function PageHeader({
  title, subtitle, action, icon, tone = "primary",
}: {
  title: string;
  subtitle?: string;
  action?: { href: string; label: string };
  icon?: IconProps["name"];
  tone?: Tone;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="flex items-start gap-3">
        {icon ? (
          <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${toneBox[tone]}`}>
            <Icon name={icon} size={21} />
          </span>
        ) : null}
        <div>
          <h1 className="text-xl font-extrabold text-base-content sm:text-2xl">{title}</h1>
          {subtitle ? <p className="mt-1 text-sm text-base-content/60">{subtitle}</p> : null}
        </div>
      </div>
      {action ? (
        <Link href={action.href} className="btn btn-primary btn-sm gap-1.5">
          <Icon name="AddSquare" size={16} /> {action.label}
        </Link>
      ) : null}
    </div>
  );
}

export function Panel({
  title, subtitle, link, children, className = "", padding = true,
}: {
  title?: string;
  subtitle?: string;
  link?: { href: string; label: string };
  children: ReactNode;
  className?: string;
  padding?: boolean;
}) {
  return (
    <section className={`card border border-base-300 bg-base-100 shadow-sm ${className}`}>
      {title || link ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-base-200 px-5 py-4 sm:px-6">
          <div>
            {title ? <h2 className="font-extrabold text-base-content">{title}</h2> : null}
            {subtitle ? <p className="mt-0.5 text-xs text-base-content/55">{subtitle}</p> : null}
          </div>
          {link ? (
            <Link href={link.href} className="text-xs font-bold text-primary hover:underline">
              {link.label} ←
            </Link>
          ) : null}
        </div>
      ) : null}
      <div className={padding ? "p-5 sm:p-6" : ""}>{children}</div>
    </section>
  );
}

/** Backwards-compatible alias used by admin pages. */
export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`card border border-base-300 bg-base-100 p-4 shadow-sm sm:p-5 ${className}`}>{children}</div>;
}

export function StatCard({
  label, value, caption, href, icon, tone = "primary", delta, deltaUp = true, priceMode,
}: {
  label: string;
  value: string | number;
  caption?: string;
  href?: string;
  icon?: IconProps["name"];
  tone?: Tone;
  /** Short trend text shown as a badge, e.g. "۱۲٪ نسبت به دیروز" */
  delta?: string;
  deltaUp?: boolean;
  /** kept for backwards compatibility — value is pre-formatted by callers */
  priceMode?: boolean;
}) {
  const inner = (
    <>
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-bold text-base-content/55">{label}</span>
        {icon ? (
          <span className={`grid h-9 w-9 place-items-center rounded-lg ${toneBox[tone]}`}>
            <Icon name={icon} size={18} />
          </span>
        ) : null}
      </div>
      <div className="mt-3 truncate text-2xl font-black tracking-tight text-base-content font-num">{value}</div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {caption ? <span className="text-[11px] text-base-content/45">{caption}</span> : null}
        {delta ? (
          <span className={`badge badge-sm gap-1 ${deltaUp ? "badge-success" : "badge-error"}`}>
            <Icon name={deltaUp ? "ArrowUp2" : "ArrowDown2"} size={12} /> {delta}
          </span>
        ) : null}
      </div>
    </>
  );
  const cls = "group block card border border-base-300 bg-base-100 p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md";
  return href ? <Link href={href} className={cls}>{inner}</Link> : <div className={cls}>{inner}</div>;
}

export function Table({ head, children, tableClassName = "" }: { head: ReactNode; children: ReactNode; tableClassName?: string }) {
  return (
    <div className="overflow-auto rounded-xl border border-base-300 bg-base-100 shadow-sm">
      <table className={`table table-zebra table-sm w-full text-right text-xs ${tableClassName}`}>
        <thead className="bg-base-200 text-base-content/70">{head}</thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function TH({ children }: { children: ReactNode }) {
  return <th className="whitespace-nowrap border-b border-base-300 px-4 py-3 text-[11px] font-extrabold">{children}</th>;
}
export function TD({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <td className={`px-4 py-3 align-middle ${className}`}>{children}</td>;
}

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`badge badge-sm ${toneBadge[tone]}`}>{children}</span>;
}

/** Legacy colour-name API still used by admin/_ui consumers. */
export function LegacyBadge({ color, children }: { color: "green" | "amber" | "rose" | "slate" | "indigo" | "cyan"; children: ReactNode }) {
  const map: Record<string, Tone> = { green: "success", amber: "warning", rose: "error", slate: "neutral", indigo: "info", cyan: "info" };
  return <Badge tone={map[color]}>{children}</Badge>;
}

const STATUS: Record<string, { label: string; tone: Tone }> = {
  published: { label: "منتشر شده", tone: "success" },
  pending: { label: "در انتظار بررسی", tone: "warning" },
  draft: { label: "پیش‌نویس", tone: "neutral" },
  rejected: { label: "رد شده", tone: "error" },
  archived: { label: "آرشیو", tone: "neutral" },
  expired: { label: "منقضی شده", tone: "neutral" },
  confirmed: { label: "تأیید شده", tone: "success" },
  cancelled: { label: "لغو شده", tone: "error" },
  completed: { label: "تکمیل شده", tone: "info" },
  paid: { label: "پرداخت شده", tone: "success" },
  unpaid: { label: "پرداخت نشده", tone: "warning" },
  open: { label: "باز", tone: "warning" },
  closed: { label: "بسته", tone: "success" },
  approved: { label: "تأیید شده", tone: "success" },
  active: { label: "فعال", tone: "success" },
  inactive: { label: "غیرفعال", tone: "neutral" },
  requested: { label: "درخواست داده شده", tone: "info" },
};

export function StatusBadge({ status }: { status: string }) {
  const s = STATUS[status] ?? { label: status, tone: "neutral" as Tone };
  return <Badge tone={s.tone}>{s.label}</Badge>;
}

export function EmptyState({ title, description, icon = "Inbox", action }: { title: string; description?: string; icon?: IconProps["name"]; action?: { href: string; label: string } }) {
  return (
    <div className="card border border-dashed border-base-300 bg-base-100">
      <div className="card-body items-center gap-2 p-10 text-center">
        <span className="grid h-14 w-14 place-items-center rounded-xl bg-primary/10 text-primary"><Icon name={icon} size={27} /></span>
        <div className="mt-1 font-bold text-base-content">{title}</div>
        {description ? <div className="text-xs leading-6 text-base-content/60">{description}</div> : null}
        {action ? <Link href={action.href} className="btn btn-primary btn-sm mt-2">{action.label}</Link> : null}
      </div>
    </div>
  );
}

export function QuickAction({ href, icon, title, hint, tone = "primary" }: { href: string; icon: IconProps["name"]; title: string; hint: string; tone?: Tone }) {
  return (
    <Link href={href} className="group flex items-center gap-3 rounded-xl border border-base-300 bg-base-100 p-3.5 transition hover:border-primary/30 hover:shadow-sm">
      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${toneBox[tone]}`}><Icon name={icon} size={18} /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-bold text-base-content">{title}</span>
        <span className="mt-0.5 block text-[11px] text-base-content/50">{hint}</span>
      </span>
      <span className="text-base-content/30 transition group-hover:-translate-x-0.5 group-hover:text-primary">←</span>
    </Link>
  );
}
