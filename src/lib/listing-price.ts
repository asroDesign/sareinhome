// Short price label shown on map pins. Same rules as the listing cards.
import { formatPrice } from "@/lib/format";

export function listingPriceLabel(p: {
  dealType: string | null; price: number | null; rentPrice: number | null; mortgagePrice: number | null; dailyPrice: number | null;
}): string {
  if (p.dealType === "daily" && p.dailyPrice) return `${formatPrice(p.dailyPrice)}/شب`;
  if (p.dealType === "rent" && (p.mortgagePrice || p.rentPrice)) return `ود ${formatPrice(p.mortgagePrice)}`;
  if (p.dealType === "mortgage" && p.mortgagePrice) return formatPrice(p.mortgagePrice);
  return formatPrice(p.price);
}
