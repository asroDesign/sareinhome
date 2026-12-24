import { Icon } from "@/components/Icon";

export function PageLoader({ label = "در حال بارگذاری..." }: { label?: string }) {
  return (
    <div className="mx-auto grid min-h-[60vh] max-w-md place-items-center px-4 py-16">
      <div className="text-center">
        <div className="relative mx-auto h-16 w-16">
          <div className="absolute inset-0 rounded-full border-4 border-primary/30"></div>
          <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-primary border-r-primary"></div>
          <div className="absolute inset-2 grid place-items-center rounded-full bg-primary/10 text-primary"><Icon name="Home2" size={19} /></div>
        </div>
        <div className="mt-5 text-sm font-medium text-base-content">{label}</div>
        <div className="mt-1 text-xs text-base-content/65">لطفاً چند لحظه صبر کنید</div>
      </div>
    </div>
  );
}

export function CardSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="overflow-hidden rounded-box shadow-md bg-base-100 p-3">
          <div className="skeleton aspect-[4/3] w-full"></div>
          <div className="mt-3 space-y-2">
            <div className="skeleton h-4 w-3/4"></div>
            <div className="skeleton h-3 w-1/2"></div>
            <div className="mt-3 flex justify-between">
              <div className="skeleton h-3 w-16"></div>
              <div className="skeleton h-3 w-20"></div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="overflow-hidden rounded-box shadow-md bg-base-100">
      <div className="grid gap-3 p-4" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {Array.from({ length: cols }).map((_, i) => (
          <div key={`h${i}`} className="skeleton h-4"></div>
        ))}
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="grid gap-3 border-t border-base-300 p-4" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
          {Array.from({ length: cols }).map((_, c) => (
            <div key={c} className="skeleton h-3"></div>
          ))}
        </div>
      ))}
    </div>
  );
}

/** Placeholder with the footprint of a stat row and two chart cards. */
export function AnalyticsSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="در حال بارگذاری آمار">
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => <div key={i} className="skeleton h-44 rounded-box" />)}
      </div>
      <div className="skeleton h-96 rounded-box" />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="skeleton h-96 rounded-box" /><div className="skeleton h-96 rounded-box" />
      </div>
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
