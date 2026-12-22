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
      className="group block overflow-hidden rounded-2xl border border-base-300 bg-base-100 transition duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-[0_22px_45px_-28px_rgba(29,58,45,.32)]"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-base-200">
        {p.coverImage ? (

          <OptimizedImage
            width={600} height={400} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            src={p.coverImage}
            alt={p.title}
            loading="lazy"
            className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="grid h-full w-full place-items-center text-4xl text-base-content/60"><Icon name="House2" size={36} /></div>
        )}
        <div className="absolute right-3 top-3 flex flex-wrap gap-1.5">
          {p.isFeatured ? (
            <span className="rounded-full bg-primary/95 px-3 py-1.5 text-[10px] font-bold text-primary-content shadow-sm backdrop-blur">
              منتخب
            </span>
          ) : null}
          {p.isUrgent ? (
            <span className="rounded-full bg-error/95 px-3 py-1.5 text-[10px] font-bold text-white shadow-sm backdrop-blur">
              فوری
            </span>
          ) : null}
          {p.hasTour ? (
            <span className="rounded-full bg-neutral/90 px-3 py-1.5 text-[10px] font-bold text-white shadow-sm backdrop-blur">
              ۳۶۰°
            </span>
          ) : null}
        </div>
        {p.isVerified ? (
          <span className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full border border-white/30 bg-base-100/95 px-3 py-1.5 text-[10px] font-bold text-primary shadow-sm backdrop-blur">
            <svg className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
              <path d="M16.7 5.3a1 1 0 010 1.4l-8 8a1 1 0 01-1.4 0l-4-4a1 1 0 011.4-1.4L8 12.6l7.3-7.3a1 1 0 011.4 0z" />
            </svg>
            تایید شده
          </span>
        ) : null}
        {p.categoryName ? (
          <span className="absolute top-3 left-3 rounded-lg bg-neutral/60 px-2 py-1 text-[11px] font-medium text-white backdrop-blur">
            {p.categoryName}
          </span>
        ) : null}
      </div>

      <div className="space-y-3.5 p-4 sm:p-5">
        <h3 className="line-clamp-2 min-h-[3rem] text-[14px] font-extrabold leading-7 text-base-content transition group-hover:text-primary">
          {p.title}
        </h3>
        <div className="flex items-center gap-1.5 text-xs text-base-content/60">
          <svg className="h-3.5 w-3.5 shrink-0 text-base-content/65" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 22s-8-7.5-8-13a8 8 0 1116 0c0 5.5-8 13-8 13z" />
            <circle cx="12" cy="9" r="3" />
          </svg>
          <span>{p.neighborhoodName ?? "—"}، {p.cityName ?? ""}</span>
        </div>

        <div className="flex items-center gap-3 border-t border-base-200 pt-3 text-[11px] font-medium text-base-content/65">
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

        <div className="flex flex-wrap items-end justify-between gap-2 border-t border-base-200 pt-3.5">
          <div className="text-sm font-black text-success font-num">{priceOf(p)}</div>
          <div className="text-[10px] text-base-content/65">{timeAgo(p.publishedAt)}</div>
        </div>
      </div>
    </Link>
  );
}
