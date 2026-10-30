import { OptimizedImage } from "@/components/OptimizedImage";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { formatArea, formatPrice, timeAgo, toFa } from "@/lib/format";
import { propertyHref } from "@/lib/property-url";

export type PropertyCardData = {
  slug: string;
  title: string;
  coverImage: string | null;
  price: number | null;
  rentPrice?: number | null;
  mortgagePrice?: number | null;
  dailyPrice?: number | null;
  area: number | null;
  rooms: number | null;
  cityName?: string | null;
  neighborhoodName?: string | null;
  categoryName?: string | null;
  isFeatured?: boolean | null;
  isUrgent?: boolean | null;
  isVerified?: boolean | null;
  hasTour?: boolean | null;
  publishedAt?: Date | string | null;
  dealType?: string | null;
};

function priceOf(p: PropertyCardData): string {
  if (p.dealType === "daily" && p.dailyPrice) return `${formatPrice(p.dailyPrice)} / شب`;
  if (p.dealType === "rent" && (p.mortgagePrice || p.rentPrice)) {
    const parts: string[] = [];
    if (p.mortgagePrice) parts.push(`ودیعه ${formatPrice(p.mortgagePrice)}`);
    if (p.rentPrice) parts.push(`اجاره ${formatPrice(p.rentPrice)}`);
    return parts.join(" • ");
  }
  if (p.dealType === "mortgage" && p.mortgagePrice) return `رهن کامل ${formatPrice(p.mortgagePrice)}`;
  return formatPrice(p.price);
}

export function PropertyCard({ p }: { p: PropertyCardData }) {
  return (
    <Link
      href={propertyHref(p.slug)}
      className="group block overflow-hidden rounded-2xl border border-[#e4e5df] bg-white transition duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-xl hover:shadow-slate-900/5"
    >
      <div className="relative aspect-[3/2] overflow-hidden bg-slate-100">
        {p.coverImage ? (

          <OptimizedImage
            width={600} height={400} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            src={p.coverImage}
            alt={p.title}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="grid h-full w-full place-items-center text-4xl text-slate-300"><Icon name="House2" size={36} /></div>
        )}
        <div className="absolute top-3 right-3 flex flex-wrap gap-1.5">
          {p.isFeatured ? (
            <span className="rounded-lg bg-[#173d35]/95 px-2 py-1 text-[11px] font-bold text-white shadow">
              منتخب
            </span>
          ) : null}
          {p.isUrgent ? (
            <span className="rounded-lg bg-rose-500/95 px-2 py-1 text-[11px] font-bold text-white shadow">
              فوری
            </span>
          ) : null}
          {p.hasTour ? (
            <span className="rounded-lg bg-slate-800/95 px-2 py-1 text-[11px] font-bold text-white shadow">
              ۳۶۰°
            </span>
          ) : null}
        </div>
        {p.isVerified ? (
          <span className="absolute bottom-3 right-3 flex items-center gap-1 rounded-lg bg-emerald-600/95 px-2 py-1 text-[11px] font-bold text-white shadow">
            <svg className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
              <path d="M16.7 5.3a1 1 0 010 1.4l-8 8a1 1 0 01-1.4 0l-4-4a1 1 0 011.4-1.4L8 12.6l7.3-7.3a1 1 0 011.4 0z" />
            </svg>
            تایید شده
          </span>
        ) : null}
        {p.categoryName ? (
          <span className="absolute top-3 left-3 rounded-lg bg-slate-900/60 px-2 py-1 text-[11px] font-medium text-white backdrop-blur">
            {p.categoryName}
          </span>
        ) : null}
      </div>

      <div className="space-y-3 p-4">
        <h3 className="line-clamp-2 min-h-[2.75rem] text-sm font-bold leading-6 text-slate-900 group-hover:text-emerald-700">
          {p.title}
        </h3>
        <div className="flex items-center gap-1 text-xs text-slate-500">
          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 22s-8-7.5-8-13a8 8 0 1116 0c0 5.5-8 13-8 13z" />
            <circle cx="12" cy="9" r="3" />
          </svg>
          <span>{p.neighborhoodName ?? "—"}، {p.cityName ?? ""}</span>
        </div>

        <div className="flex items-center gap-3 border-t border-slate-100 pt-3 text-[12px] text-slate-600">
          {p.area ? (
            <span className="flex items-center gap-1">
              <Icon name="Ruler" size={15} /> {formatArea(p.area)}
            </span>
          ) : null}
          {p.rooms ? (
            <span className="flex items-center gap-1">
              <Icon name="BedDouble" size={15} /> {toFa(p.rooms)} خواب
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <div className="text-sm font-extrabold text-emerald-700 font-num">{priceOf(p)}</div>
          <div className="text-[11px] text-slate-400">{timeAgo(p.publishedAt)}</div>
        </div>
      </div>
    </Link>
  );
}
