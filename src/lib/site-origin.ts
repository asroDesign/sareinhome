export function normalizeSiteOrigin(value: string | undefined): string | null {
  if (!value?.trim()) return null;
  try {
    const url = new URL(value.trim());
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null;
    return url.origin;
  } catch { return null; }
}

export function resolveSiteOrigin(configured: string | undefined, host: string | null, protocol: string | null): string {
  const canonical = normalizeSiteOrigin(configured);
  if (canonical) return canonical;
  if (host && /^[a-zA-Z0-9.\-:[\]]+$/.test(host)) {
    const local = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host);
    const scheme = protocol === 'http' || protocol === 'https' ? protocol : local ? 'http' : 'https';
    const origin = normalizeSiteOrigin(`${scheme}://${host}`);
    if (origin) return origin;
  }
  return 'http://localhost:3000';
}
