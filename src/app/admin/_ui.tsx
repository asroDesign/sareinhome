import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconProps } from "@/components/Icon";

export function PageHeader({
  title, subtitle, action, icon,
}: {
  title: string;
  subtitle?: string;
  action?: { href: string; label: string };
  icon?: IconProps["name"];
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="flex items-start gap-3">
        {icon ? <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary"><Icon name={icon} size={21} /></span> : null}
        <div>
          <h1 className="text-2xl font-extrabold text-base-content">{title}</h1>
          {subtitle ? <p className="mt-1 text-sm text-base-content/60">{subtitle}</p> : null}
        </div>
      </div>
      {action ? (
        <Link href={action.href} className="btn btn-primary btn-sm rounded-xl px-4 text-sm font-bold">
          {action.label}
        </Link>
      ) : null}
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`card rounded-3xl border border-base-300 bg-base-100 p-4 shadow-sm ring-1 ring-base-300/30 sm:p-5 ${className}`}>{children}</div>
  );
}

export function Table({ head, children, tableClassName = "" }: { head: ReactNode; children: ReactNode; tableClassName?: string }) {
  return (
    <div className="overflow-auto rounded-2xl border border-base-300 bg-base-100 shadow-sm">
      <table className={`table table-zebra table-sm w-full text-right text-xs [&_tbody_tr]:transition-colors ${tableClassName}`}>
        <thead className="sticky top-0 z-10 bg-base-200 text-base-content/70">{head}</thead>
        <tbody className="divide-y divide-base-200">{children}</tbody>
      </table>
    </div>
  );
}

export function TH({ children }: { children: ReactNode }) {
  return <th className="whitespace-nowrap border-b border-base-300 px-4 py-3.5 text-[11px] font-extrabold">{children}</th>;
}
export function TD({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <td className={`px-4 py-3.5 align-middle ${className}`}>{children}</td>;
}

export function Badge({ color, children }: { color: "green" | "amber" | "rose" | "slate" | "indigo" | "cyan"; children: ReactNode }) {
  const colors: Record<string, string> = {
    green: "badge-success",
    amber: "badge-warning",
    rose: "badge-error",
    slate: "badge-ghost",
    indigo: "badge-info",
    cyan: "badge-info",
  };
  return <span className={`badge badge-sm ${colors[color]}`}>{children}</span>;
}

export function EmptyState({ title, description, icon = "Inbox" }: { title: string; description?: string; icon?: IconProps["name"] }) {
  return (
    <div className="card rounded-2xl border border-dashed border-base-300 bg-base-100">
      <div className="card-body items-center gap-2 p-10 text-center">
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-primary/10 text-primary"><Icon name={icon} size={27} /></span>
        <div className="mt-1 font-bold text-base-content">{title}</div>
        {description ? <div className="text-xs text-base-content/60">{description}</div> : null}
      </div>
    </div>
  );
}
