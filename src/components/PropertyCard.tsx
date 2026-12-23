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
      className="group block overflow-hidden rounded-box shadow-md bg-base-100 transition duration-300 hover:-translate-y-1 hover:shadow-xl"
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
            <span className="badge badge-primary">
              منتخب
            </span>
          ) : null}
          {p.isUrgent ? (
            <span className="badge badge-error">
              فوری
            </span>
          ) : null}
          {p.hasTour ? (
            <span className="badge badge-neutral">
              ۳۶۰°
            </span>
          ) : null}
        </div>
        {p.isVerified ? (
          <span className="badge absolute bottom-3 right-3 gap-1 border-0 bg-base-100 text-primary">
            <Icon name="TickCircle" size={14} /> تایید شده
          </span>
        ) : null}
        {p.categoryName ? (
          <span className="badge absolute left-3 top-3 border-0 bg-base-100/95 text-base-content">
            {p.categoryName}
          </span>
        ) : null}
      </div>

      <div className="space-y-3 p-5">
        <h3 className="line-clamp-2 min-h-12 text-base font-medium leading-6 text-base-content transition group-hover:text-primary">
          {p.title}
        </h3>
        <div className="flex items-center gap-1.5 ds-small text-base-content/70">
          <Icon name="MapPin" size={16} className="text-base-content/50" />
          <span>{p.neighborhoodName ?? "—"}، {p.cityName ?? ""}</span>
        </div>

        <div className="flex items-center gap-4 ds-small text-base-content/75">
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

        <div className="flex flex-wrap items-end justify-between gap-2 border-t border-base-300 pt-3">
          <div className="text-base font-medium text-primary font-num">{priceOf(p)}</div>
          <div className="ds-small text-base-content/55">{timeAgo(p.publishedAt)}</div>
        </div>
      </div>
    </Link>
  );
}
