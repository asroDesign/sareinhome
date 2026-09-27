"use client";

import { useEffect } from "react";

/**
 * Registers the service worker on page load.
 * Idempotent — safe to include on every page via the root layout.
 */
export function PWARegister() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;
    // Register asynchronously — don't block hydration
    const t = setTimeout(() => {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }, 800);
    return () => clearTimeout(t);
  }, []);
  return null;
}
