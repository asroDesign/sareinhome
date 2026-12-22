/**
 * Shared UI primitives — the single source for cards, stat tiles, tables,
 * badges, page headers and empty states across every panel.
 *
 * Visual system (measured from the Sneat / Modernize reference demos):
 *   typography  display 24px · title 18px · body 15px · small 13px · caption 12px
 *   icons       xs 14 · sm 16 · md 20 · lg 24 · xl 28 · 2xl 32
 *   stat tile   48px tinted icon square, 14px label, 24px value, 13px delta
 *   card        white, 1px soft border, 8px radius, soft shadow
 * Pages should use these primitives instead of hand-rolled markup so the
 * scale stays consistent everywhere.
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
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="flex items-start gap-4">
        {icon ? (
          <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${toneBox[tone]}`}>
            <Icon name={icon} size={22} />
          </span>
        ) : null}
        <div>
          <h1 className="ds-display text-base-content">{title}</h1>
          {subtitle ? <p className="mt-1 ds-small text-base-content/60">{subtitle}</p> : null}
        </div>
      </div>
      {action ? (
        <Link href={action.href} className="btn btn-primary gap-2">
          <Icon name="AddSquare" size={18} /> {action.label}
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
    <section className={`card border border-base-300 bg-base-100 ${className}`}>
      {title || link ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-base-200 px-6 py-6">
          <div>
            {title ? <h2 className="ds-title text-base-content">{title}</h2> : null}
            {subtitle ? <p className="mt-1 ds-small text-base-content/60">{subtitle}</p> : null}
          </div>
          {link ? (
            <Link href={link.href} className="ds-small font-medium text-primary hover:underline">
              {link.label} ←
            </Link>
          ) : null}
        </div>
      ) : null}
      <div className={padding ? "p-6" : ""}>{children}</div>
    </section>
  );
}

/**
 * Modernize DashboardCard (adminmart): CardContent padding 30px, card title
 * h5 (18px / 600), subtitle subtitle2 (14px / 400, secondary), header Stack
 * with 24px gap. Used for the admin home dashboard.
 */
export function DashboardCard({
  title, subtitle, action, children, className = "", padding = true,
}: {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  padding?: boolean;
}) {
  return (
    <section className={`rounded-[7px] border border-base-300 bg-base-100 shadow-[0_2px_4px_rgba(0,0,0,0.08)] ${className}`}>
      {(title || action) && (
        <div className="flex items-start justify-between gap-4 px-[30px] pb-6 pt-[30px]">
          <div className="min-w-0">
            {title ? <h5 className="text-[18px] font-semibold leading-[1.6] text-base-content">{title}</h5> : null}
            {subtitle ? <p className="mt-1 text-sm leading-6 text-base-content/60">{subtitle}</p> : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      )}
      <div className={padding ? "px-[30px] pb-[30px]" : ""}>{children}</div>
    </section>
  );
}

/** Backwards-compatible alias used by admin pages. */
export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`card border border-base-300 bg-base-100 p-6 ${className}`}>{children}</div>;
}

/** Sneat-style delta: ↑/↓ arrow + percent, success for up / error for down. */
export function Delta({ value, up = true, className = "" }: { value: string; up?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 ds-small font-medium ${up ? "text-success" : "text-error"} ${className}`}>
      <Icon name={up ? "ArrowUp2" : "ArrowDown2"} size={14} />
      {value}
    </span>
  );
}

/**
 * Sneat analytics stat tile: tinted 48px icon square, 14px label, 24px
 * value, 13px delta/caption. Used on the admin dashboard and other panels.
 */
export function StatCard({
  label, value, caption, href, icon, tone = "primary", delta, deltaUp = true, priceMode,
}: {
  label: string;
  value: string | number;
  caption?: string;
  href?: string;
  icon?: IconProps["name"];
  tone?: Tone;
  /** Short trend text shown next to the value, e.g. "+۲۸٪ نسبت به هفته قبل" */
  delta?: string;
  deltaUp?: boolean;
  /** kept for backwards compatibility — value is pre-formatted by callers */
  priceMode?: boolean;
}) {
  const inner = (
    <>
      {icon ? (
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${toneBox[tone]}`}>
          <Icon name={icon} size={22} />
        </span>
      ) : null}
      <p className="mb-1 mt-4 ds-body text-base-content/70">{label}</p>
      <div className="ds-display mb-3 truncate font-num text-base-content">{value}</div>
      <div className="flex flex-wrap items-center gap-2">
        {delta ? <Delta value={delta} up={deltaUp} /> : null}
        {caption ? <span className="ds-small text-base-content/60">{caption}</span> : null}
      </div>
    </>
  );
  const cls = "group block card border border-base-300 bg-base-100 p-6 transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md";
  return href ? <Link href={href} className={cls}>{inner}</Link> : <div className={cls}>{inner}</div>;
}

export function Table({ head, children, tableClassName = "" }: { head: ReactNode; children: ReactNode; tableClassName?: string }) {
  return (
    <div className="overflow-auto rounded-lg border border-base-300 bg-base-100">
      <table className={`table table-zebra w-full text-right ${tableClassName}`}>
        <thead className="bg-base-200/60 text-base-content/70">{head}</thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function TH({ children }: { children: ReactNode }) {
  return <th className="whitespace-nowrap border-b border-base-300 px-4 py-3 text-[13px] font-semibold">{children}</th>;
}
export function TD({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <td className={`px-4 py-3 align-middle ${className}`}>{children}</td>;
}

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`badge ${toneBadge[tone]}`}>{children}</span>;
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
        <span className="grid h-14 w-14 place-items-center rounded-lg bg-primary/10 text-primary"><Icon name={icon} size={28} /></span>
        <div className="ds-title mt-1 text-base-content">{title}</div>
        {description ? <div className="ds-small leading-7 text-base-content/60">{description}</div> : null}
        {action ? <Link href={action.href} className="btn btn-primary btn-sm mt-2">{action.label}</Link> : null}
      </div>
    </div>
  );
}

export function QuickAction({ href, icon, title, hint, tone = "primary" }: { href: string; icon: IconProps["name"]; title: string; hint: string; tone?: Tone }) {
  return (
    <Link href={href} className="group flex items-center gap-3 rounded-lg border border-base-300 bg-base-100 p-4 transition hover:border-primary/30 hover:shadow-sm">
      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${toneBox[tone]}`}><Icon name={icon} size={22} /></span>
      <span className="min-w-0 flex-1">
          <span className="ds-body font-medium text-base-content">{title}</span>
        <span className="mt-0.5 block ds-caption text-base-content/65">{hint}</span>
      </span>
      <span className="text-base-content/65 transition group-hover:-translate-x-0.5 group-hover:text-primary">←</span>
    </Link>
  );
}

/** Sneat transactions list row: tinted icon tile + title/subtitle + amount. */
export function TransactionRow({
  icon, tone = "neutral", title, subtitle, amount, amountUp,
}: {
  icon: IconProps["name"];
  tone?: Tone;
  title: string;
  subtitle?: string;
  amount: string;
  amountUp?: boolean;
}) {
  return (
    <div className="flex items-center gap-3 py-3">
      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${toneBox[tone]}`}>
        <Icon name={icon} size={20} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="truncate ds-body font-medium text-base-content">{title}</div>
        {subtitle ? <div className="mt-0.5 ds-small text-base-content/60">{subtitle}</div> : null}
      </div>
      <span className={`font-num ds-small font-bold ${amountUp === false ? "text-error" : "text-base-content"}`}>{amount}</span>
    </div>
  );
}

/** Sneat activity timeline item: dot, connector line, title + time + body. */
export function TimelineItem({
  icon, tone = "primary", title, time, children,
}: {
  icon: IconProps["name"];
  tone?: Tone;
  title: string;
  time: string;
  children?: ReactNode;
}) {
  return (
    <li className="relative flex gap-4 pb-6 last:pb-0">
      <span className={`relative z-10 grid h-10 w-10 shrink-0 place-items-center rounded-full ring-4 ring-base-100 ${toneBox[tone]}`}>
        <Icon name={icon} size={18} />
      </span>
      <span className="absolute inset-y-0 right-[19px] w-px bg-base-300" aria-hidden="true" />
      <div className="min-w-0 flex-1 pt-1">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="ds-small font-bold text-base-content">{title}</span>
          <span className="ds-small text-base-content/60">{time}</span>
        </div>
        {children ? <div className="mt-1 ds-small leading-6 text-base-content/60">{children}</div> : null}
      </div>
    </li>
  );
}
