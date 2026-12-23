// Persian digit conversion & number formatting

const FA_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

export function toFa(input: string | number | null | undefined): string {
  if (input === null || input === undefined) return "";
  return String(input).replace(/[0-9]/g, (d) => FA_DIGITS[Number(d)]);
}

export function formatNumber(n: number | null | undefined): string {
  if (n === null || n === undefined) return "—";
  return toFa(new Intl.NumberFormat("en-US").format(n));
}

export function parseAmount(input: string | null | undefined): number {
  if (!input) return 0;
  const digits = input
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[,_،٬\s]/g, "");
  const amount = Number(digits);
  return Number.isFinite(amount) ? amount : 0;
}

/**
 * Format an amount in tomans as a short human readable value.
 *  1,200,000,000 => ۱٫۲ میلیارد
 *      45,000,000 => ۴۵ میلیون
 */
export function formatPrice(n: number | null | undefined): string {
  if (n === null || n === undefined || n === 0) return "توافقی";
  if (n >= 1_000_000_000) {
    const v = n / 1_000_000_000;
    return `${toFa(v.toFixed(v >= 10 ? 0 : 1))} میلیارد تومان`;
  }
  if (n >= 1_000_000) {
    const v = n / 1_000_000;
    return `${toFa(v.toFixed(0))} میلیون تومان`;
  }
  return `${formatNumber(n)} تومان`;
}

export function formatArea(m2?: number | null): string {
  if (!m2) return "—";
  return `${toFa(m2)} متر`;
}

export function timeAgo(date: Date | string | null | undefined): string {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return "چند لحظه پیش";
  if (diff < 3600) return `${toFa(Math.floor(diff / 60))} دقیقه پیش`;
  if (diff < 86400) return `${toFa(Math.floor(diff / 3600))} ساعت پیش`;
  if (diff < 604800) return `${toFa(Math.floor(diff / 86400))} روز پیش`;
  if (diff < 2592000) return `${toFa(Math.floor(diff / 604800))} هفته پیش`;
  return `${toFa(Math.floor(diff / 2592000))} ماه پیش`;
}

export function slugify(input: string): string {
  return input
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\p{L}\p{N}-]/gu, "")
    .toLowerCase();
}

/** Amounts in statistics: zero is a real value here, not "negotiable". */
export function formatMoney(amount: number): string {
  return amount === 0 ? "۰ تومان" : formatPrice(Math.round(amount));
}
