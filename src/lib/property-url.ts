/** Build a browser-safe URL for a property whose slug may contain Persian text. */
export function propertyHref(slug: string): string {
  return `/properties/${encodeURIComponent(normalizePropertySlug(slug))}`;
}

/** Normalize route params that may arrive as raw Unicode or percent-encoded text. */
export function normalizePropertySlug(value: string): string {
  let decoded = value;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const next = decodeURIComponent(decoded);
      if (next === decoded) break;
      decoded = next;
    } catch {
      // Keep the last valid value if the slug contains an incomplete escape sequence.
      break;
    }
  }
  return decoded.trim().normalize("NFC");
}
