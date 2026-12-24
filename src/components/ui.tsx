/**
 * Shared UI primitives — the single source for cards, stat tiles, tables,
 * badges, page headers and empty states across every panel.
 *
 * Sneat primitives (forms, lists, stats) and Modernize primitives
 * (DashboardCard, RoundDelta) share this file. All measurements come from
 * the rendered reference pages — see docs/design-system.md.
 */
import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconProps } from "@/components/Icon";
import { toFa } from "@/lib/format";

export type Tone = "primary" | "secondary" | "accent" | "info" | "success" | "warning" | "error" | "neutral";

/** Sneat .bg-label-* — 16% tint with the solid tone as foreground. */
export const toneBox: Record<Tone, string> = {
  primary: "bg-primary/15 text-primary",
  secondary: "bg-secondary/15 text-secondary",
  accent: "bg-accent/15 text-accent",
  info: "bg-info/15 text-info",
  success: "bg-success/15 text-success",
  warning: "bg-warning/15 text-warning",
  error: "bg-error/15 text-error",
  neutral: "bg-secondary/15 text-secondary",
};
const toneBadge: Record<Tone, string> = {
  primary: "badge-primary",
  secondary: "badge-secondary",
  accent: "badge-accent",
  info: "badge-info",
  success: "badge-success",
  warning: "badge-warning",
  error: "badge-error",
  neutral: "badge-secondary",
};

/** Sneat .avatar + .avatar-initial: 38px tinted square, 22px icon. */
export function IconTile({ icon, tone = "primary", size = "md", className = "" }: { icon: IconProps["name"]; tone?: Tone; size?: "md" | "lg"; className?: string }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-field ${size === "lg" ? "size-12" : "size-9.5"} ${toneBox[tone]} ${className}`}>
      <Icon name={icon} size={size === "lg" ? 28 : 22} />
    </span>
  );
}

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
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div className="flex min-w-0 items-center gap-3">
        {icon ? <IconTile icon={icon} tone={tone} /> : null}
        <div className="min-w-0">
          <h1 className="ds-title text-base-content">{title}</h1>
          {subtitle ? <p className="ds-small text-base-content/70">{subtitle}</p> : null}
        </div>
      </div>
      {action ? (
        <Link href={action.href} className="btn btn-primary">
          <Icon name="Add" size={18} /> {action.label}
        </Link>
      ) : null}
    </div>
  );
}

/** Sneat card: 24px header without divider, 24px body. */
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
  const hasHeader = Boolean(title || link);
  return (
    <section className={`card min-w-0 bg-base-100 ${className}`}>
      {hasHeader ? (
        <div className="flex flex-wrap items-start justify-between gap-3 p-6">
          <div className="min-w-0">
            {title ? <h2 className="ds-title text-base-content">{title}</h2> : null}
            {subtitle ? <p className="ds-small text-base-content/60">{subtitle}</p> : null}
          </div>
          {link ? (
            <Link href={link.href} className="btn btn-soft btn-primary btn-sm">
              {link.label} <Icon name="ArrowLeft2" size={14} />
            </Link>
          ) : null}
        </div>
      ) : null}
      <div className={padding ? (hasHeader ? "px-6 pb-6" : "p-6") : ""}>{children}</div>
    </section>
  );
}

/**
 * Modernize DashboardCard: 30px padding, 7px radius, elevation-9 shadow,
 * h5 title (18px/600), subtitle2 (14px), optional full-bleed footer.
 */
export function DashboardCard({
  title, subtitle, action, children, footer, className = "", padding = true,
}: {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  className?: string;
  padding?: boolean;
}) {
  const hasHeader = Boolean(title || action);
  return (
    <section className={`card min-w-0 overflow-hidden bg-base-100 shadow-modernize ${className}`}>
      {hasHeader ? (
        <div className="flex items-center justify-between gap-4 px-7.5 pb-6 pt-7.5">
          <div className="min-w-0">
            {title ? <h2 className="text-lg font-semibold text-base-content">{title}</h2> : null}
            {subtitle ? <p className="text-sm text-base-content/75">{subtitle}</p> : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      ) : null}
      <div className={padding ? `grow px-7.5 pb-7.5 ${hasHeader ? "" : "pt-7.5"}` : "grow"}>{children}</div>
      {footer}
    </section>
  );
}

/** Modernize trend: 27px tinted circle with a diagonal arrow, 600 percent, caption. */
export function RoundDelta({ value, caption }: { value: number; caption?: string }) {
  const up = value >= 0;
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className={`grid size-6.75 place-items-center rounded-full ${up ? "bg-success/12 text-success" : "bg-error/15 text-error"}`}>
        <Icon name={up ? "ArrowUpLeft" : "ArrowDownRight"} size={18} />
      </span>
      <span dir="ltr" className="font-num font-semibold text-base-content">{up ? "+" : "−"}{toFa(Math.abs(value))}٪</span>
      {caption ? <span className="text-base-content/75">{caption}</span> : null}
    </div>
  );
}

/** Backwards-compatible alias used by admin pages. */
export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`card bg-base-100 p-6 ${className}`}>{children}</div>;
}

/** Sneat trend: 13px arrow + percent, success for up / error for down. */
export function Delta({ value, up = true, className = "" }: { value: string; up?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 ds-small ${up ? "text-success" : "text-error"} ${className}`}>
      <Icon name={up ? "ArrowUp" : "ArrowDown"} size={16} />
      <span dir="ltr" className="font-num">{value}</span>
    </span>
  );
}

/**
 * Sneat analytics stat card: 38px avatar with a "more" shortcut, 15px
 * label, 24px/500 value, 13px trend or caption.
 */
export function StatCard({
  label, value, caption, href, icon, tone = "primary", delta, deltaUp = true, className = "",
}: {
  label: string;
  value: string | number;
  caption?: string;
  href?: string;
  icon?: IconProps["name"];
  tone?: Tone;
  /** Short trend text, e.g. "+۲۸٪" */
  delta?: string;
  deltaUp?: boolean;
  /** kept for backwards compatibility — value is pre-formatted by callers */
  priceMode?: boolean;
  className?: string;
}) {
  const inner = (
    <>
      {icon ? (
        <div className="mb-4 flex items-start justify-between">
          <IconTile icon={icon} tone={tone} />
          {href ? <Icon name="MoreVertical" size={20} className="text-base-content/40" /> : null}
        </div>
      ) : null}
      <p className="mb-1 truncate ds-body text-base-content/80">{label}</p>
      <div className={`mb-2 font-num text-base-content ${String(value).length > 10 ? "ds-title text-xl" : "ds-display"}`}>{value}</div>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {delta ? <Delta value={delta} up={deltaUp} /> : null}
        {caption ? <span className="ds-small text-base-content/60">{caption}</span> : null}
      </div>
    </>
  );
  const cls = `card min-w-0 bg-base-100 p-6 ${className}`;
  return href ? <Link href={href} className={`${cls} transition-shadow hover:shadow-lg`}>{inner}</Link> : <div className={cls}>{inner}</div>;
}

/** Sneat table inside its own card: hairline rows, hover state, no zebra. */
export function Table({ head, children, tableClassName = "" }: { head: ReactNode; children: ReactNode; tableClassName?: string }) {
  return (
    <div className="data-table card overflow-x-auto bg-base-100">
      <table className={`table w-full text-right ${tableClassName}`}>
        <thead>{head}</thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

/** daisyUI join pager. `href` builds the link for a page, keeping active filters. */
export function Pagination({ page, total, perPage, href }: { page: number; total: number; perPage: number; href: (page: number) => string }) {
  const pages = Math.max(1, Math.ceil(total / perPage));
  if (pages === 1) return null;
  const near = [...new Set([1, page - 1, page, page + 1, pages])].filter((n) => n >= 1 && n <= pages);
  return (
    <nav aria-label="صفحه‌بندی" className="flex flex-wrap items-center justify-between gap-3">
      <span className="ds-small font-num text-base-content/70">نمایش {toFa((page - 1) * perPage + 1)} تا {toFa(Math.min(page * perPage, total))} از {toFa(total)}</span>
      <div className="flex flex-wrap gap-1">
        {page > 1 ? <Link href={href(page - 1)} prefetch={false} aria-label="صفحه قبل" className="btn btn-sm btn-square"><Icon name="ArrowRight2" size={16} /></Link> : null}
        {near.map((n, i) => (
          <span key={n} className="contents">
            {i > 0 && n - near[i - 1] > 1 ? <span className="px-1 text-base-content/50">…</span> : null}
            <Link href={href(n)} prefetch={false} aria-current={n === page ? "page" : undefined} className={`btn btn-sm min-w-7.5 px-2 font-num ${n === page ? "btn-primary" : ""}`}>{toFa(n)}</Link>
          </span>
        ))}
        {page < pages ? <Link href={href(page + 1)} prefetch={false} aria-label="صفحه بعد" className="btn btn-sm btn-square"><Icon name="ArrowLeft2" size={16} /></Link> : null}
      </div>
    </nav>
  );
}

export function TH({ children, className = "" }: { children?: ReactNode; className?: string }) {
  return <th className={`whitespace-nowrap ${className}`}>{children}</th>;
}
export function TD({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <td className={className}>{children}</td>;
}

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`badge badge-soft ${toneBadge[tone]}`}>{children}</span>;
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
    <div className="card items-center gap-2 bg-base-100 p-10 text-center">
      <IconTile icon={icon} size="lg" />
      <div className="mt-2 ds-title text-base-content">{title}</div>
      {description ? <div className="ds-body text-base-content/70">{description}</div> : null}
      {action ? <Link href={action.href} className="btn btn-primary mt-3">{action.label}</Link> : null}
    </div>
  );
}

export function QuickAction({ href, icon, title, hint, tone = "primary" }: { href: string; icon: IconProps["name"]; title: string; hint: string; tone?: Tone }) {
  return (
    <Link href={href} className="group flex items-center gap-3 rounded-box bg-base-100 p-4 shadow-md transition-shadow hover:shadow-lg">
      <IconTile icon={icon} tone={tone} />
      <span className="min-w-0 flex-1">
        <span className="block ds-body text-base-content">{title}</span>
        <span className="block ds-small text-base-content/60">{hint}</span>
      </span>
      <Icon name="ArrowLeft2" size={18} className="text-base-content/50 transition group-hover:-translate-x-0.5 group-hover:text-primary" />
    </Link>
  );
}

/** Sneat list row: 38px avatar, 13px overline + 15px title, amount at the end. */
export function TransactionRow({
  icon, tone = "neutral", title, subtitle, amount, unit, amountUp, titleFirst = false,
}: {
  icon: IconProps["name"];
  tone?: Tone;
  title: string;
  subtitle?: string;
  amount: string;
  unit?: string;
  amountUp?: boolean;
  /** Title above the small line (Order Statistics) instead of below (Transactions). */
  titleFirst?: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <IconTile icon={icon} tone={tone} />
      <div className={`flex min-w-0 flex-1 ${titleFirst ? "flex-col" : "flex-col-reverse"}`}>
        <span className="truncate ds-body text-base-content">{title}</span>
        {subtitle ? <span className="truncate ds-small text-base-content/70">{subtitle}</span> : null}
      </div>
      <span className="shrink-0 whitespace-nowrap ds-body font-num">
        <span className={amountUp === false ? "text-error" : "text-base-content"}>{amount}</span>
        {unit ? <span className="ms-1.5 text-base-content/50">{unit}</span> : null}
      </span>
    </div>
  );
}

/** Sneat activity timeline: 12px dot with a tinted halo on a hairline rail. */
export function TimelineItem({
  tone = "primary", title, time, children,
}: {
  icon?: IconProps["name"];
  tone?: Tone;
  title: string;
  time: string;
  children?: ReactNode;
}) {
  const dot: Record<Tone, string> = {
    primary: "bg-primary ring-primary/15", secondary: "bg-secondary ring-secondary/15", accent: "bg-accent ring-accent/15",
    info: "bg-info ring-info/15", success: "bg-success ring-primary/15", warning: "bg-warning ring-warning/15",
    error: "bg-error ring-error/15", neutral: "bg-secondary ring-secondary/15",
  };
  return (
    <li className="relative flex gap-5 pb-6 last:pb-0 before:absolute before:inset-y-0 before:right-[5.5px] before:top-2 before:w-px before:bg-base-300 last:before:hidden">
      <span className={`relative mt-1.5 size-3 shrink-0 rounded-full ring-4 ${dot[tone]}`} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="ds-body text-base-content">{title}</span>
          <span className="ds-small text-base-content/50">{time}</span>
        </div>
        {children ? <div className="mt-1 line-clamp-2 ds-small text-base-content/70">{children}</div> : null}
      </div>
    </li>
  );
}

/** Flat link row for lists inside a card (no nested card chrome). */
export function ShortcutRow({ href, icon, title, hint, tone = "primary" }: { href: string; icon: IconProps["name"]; title: string; hint: string; tone?: Tone }) {
  return (
    <Link href={href} className="group flex items-center gap-3">
      <IconTile icon={icon} tone={tone} />
      <span className="min-w-0 flex-1">
        <span className="block truncate ds-body text-base-content group-hover:text-primary">{title}</span>
        <span className="block truncate ds-small text-base-content/70">{hint}</span>
      </span>
      <Icon name="ArrowLeft2" size={18} className="text-base-content/45 group-hover:text-primary" />
    </Link>
  );
}
