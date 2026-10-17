import Link from "next/link";
import type { ReactNode } from "react";

export function PageHeader({
  title, subtitle, action,
}: {
  title: string;
  subtitle?: string;
  action?: { href: string; label: string };
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">{title}</h1>
        {subtitle ? <p className="mt-1 text-sm text-slate-500">{subtitle}</p> : null}
      </div>
      {action ? (
        <Link href={action.href} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700">
          {action.label}
        </Link>
      ) : null}
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-slate-200 bg-white p-5 ${className}`}>{children}</div>
  );
}

export function Table({ head, children }: { head: ReactNode; children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <table className="w-full text-right text-xs">
        <thead className="bg-slate-50 text-slate-600">{head}</thead>
        <tbody className="divide-y divide-slate-100">{children}</tbody>
      </table>
    </div>
  );
}

export function TH({ children }: { children: ReactNode }) {
  return <th className="whitespace-nowrap p-3 font-bold">{children}</th>;
}
export function TD({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <td className={`p-3 ${className}`}>{children}</td>;
}

export function Badge({ color, children }: { color: "green" | "amber" | "rose" | "slate" | "indigo" | "cyan"; children: ReactNode }) {
  const colors: Record<string, string> = {
    green: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    rose: "bg-rose-50 text-rose-700",
    slate: "bg-slate-100 text-slate-700",
    indigo: "bg-indigo-50 text-indigo-700",
    cyan: "bg-cyan-50 text-cyan-700",
  };
  return <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${colors[color]}`}>{children}</span>;
}

export function EmptyState({ title, description, icon = "📭" }: { title: string; description?: string; icon?: string }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
      <div className="text-5xl">{icon}</div>
      <div className="mt-3 font-bold text-slate-800">{title}</div>
      {description ? <div className="mt-1 text-xs text-slate-500">{description}</div> : null}
    </div>
  );
}
