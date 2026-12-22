import { CardSkeleton } from "@/components/Loading";

export default function Loading() {
  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 lg:grid-cols-[280px_1fr]">
      <div className="rounded-2xl border border-base-300 bg-base-100 p-5">
        <div className="skeleton h-8 w-32 rounded"></div>
        <div className="mt-4 space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton h-10 w-full rounded"></div>
          ))}
        </div>
      </div>
      <div>
        <div className="skeleton mb-4 h-12 w-full rounded"></div>
        <CardSkeleton count={9} />
      </div>
    </div>
  );
}
