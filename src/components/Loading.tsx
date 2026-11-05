import { Icon } from "@/components/Icon";

export function PageLoader({ label = "در حال بارگذاری..." }: { label?: string }) {
  return (
    <div className="mx-auto grid min-h-[60vh] max-w-md place-items-center px-4 py-16">
      <div className="text-center">
        <div className="relative mx-auto h-16 w-16">
          <div className="absolute inset-0 rounded-full border-4 border-emerald-100"></div>
          <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-emerald-500 border-r-emerald-500"></div>
          <div className="absolute inset-2 grid place-items-center rounded-full bg-emerald-50 text-emerald-600"><Icon name="Home2" size={19} /></div>
        </div>
        <div className="mt-5 text-sm font-bold text-slate-700">{label}</div>
        <div className="mt-1 text-xs text-slate-400">لطفاً چند لحظه صبر کنید</div>
      </div>
    </div>
  );
}

export function CardSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-3">
          <div className="skeleton aspect-[4/3] w-full rounded-xl"></div>
          <div className="mt-3 space-y-2">
            <div className="skeleton h-4 w-3/4 rounded"></div>
            <div className="skeleton h-3 w-1/2 rounded"></div>
            <div className="mt-3 flex justify-between">
              <div className="skeleton h-3 w-16 rounded"></div>
              <div className="skeleton h-3 w-20 rounded"></div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="grid gap-3 p-4" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {Array.from({ length: cols }).map((_, i) => (
          <div key={`h${i}`} className="skeleton h-4 rounded"></div>
        ))}
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="grid gap-3 border-t border-slate-100 p-4" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
          {Array.from({ length: cols }).map((_, c) => (
            <div key={c} className="skeleton h-3 rounded"></div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function Spinner({ size = 20 }: { size?: number }) {
  return (
    <div
      className="inline-block animate-spin rounded-full border-2 border-current border-t-transparent"
      style={{ width: size, height: size }}
      aria-label="در حال بارگذاری"
    />
  );
}
