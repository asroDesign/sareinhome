import { headers } from 'next/headers';
import { resolveSiteOrigin } from './site-origin';

export async function getSiteUrl(): Promise<string> {
  const requestHeaders = await headers();
  const trustProxy = process.env.TRUST_PROXY === 'true';
  const host = (trustProxy ? requestHeaders.get('x-forwarded-host') : null)?.split(',')[0]?.trim() || requestHeaders.get('host');
  const protocol = trustProxy ? requestHeaders.get('x-forwarded-proto')?.split(',')[0]?.trim() ?? null : null;
  return resolveSiteOrigin(process.env.SITE_URL || process.env.APP_URL || process.env.NEXT_PUBLIC_SITE_URL, host, protocol);
}
