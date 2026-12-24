/** Only same-site paths may be used as a post-login destination. */
export function safeNext(next: string | undefined | null): string | null {
  return next && /^\/(?![/\\])/.test(next) ? next : null;
}
