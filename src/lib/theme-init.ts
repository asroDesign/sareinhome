/**
 * Inline script applied in the root layout before first paint so the saved
 * light/dark choice (localStorage `sarein-theme`) is active immediately.
 * Kept in a server-safe module: calling it from a `"use client"` file during
 * prerender throws, so the string builder must not live in ThemeToggle.tsx.
 */
export function themeInitScript(): string {
  return `(function(){try{var t=localStorage.getItem('sarein-theme');if(t==='sarein-dark'||t==='sarein'){document.documentElement.dataset.theme=t;}else if(window.matchMedia('(prefers-color-scheme: dark)').matches){document.documentElement.dataset.theme='sarein-dark';}else{document.documentElement.dataset.theme='sarein';}}catch(e){document.documentElement.dataset.theme='sarein';}})();`;
}
