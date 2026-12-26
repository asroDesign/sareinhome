// Persian-aware normalization for live search: unifies Arabic/Persian letters and drops zero-width joiners.
export function normalizeSearch(input: string): string {
  return input
    .replace(/\u200c/g, "")
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\u064B-\u065F]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}
