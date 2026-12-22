"use client";

/**
 * Light / dark switcher. The initial theme is applied by an inline
 * script in the root layout (before first paint); this component only
 * toggles and persists the choice. DaisyUI themes: `sarein` / `sarein-dark`.
 */
import { useState } from "react";
import { Icon } from "@/components/Icon";

export function themeInitScript() {
  return `(function(){try{var t=localStorage.getItem('sarein-theme');if(t==='sarein-dark'||t==='sarein'){document.documentElement.dataset.theme=t;}else if(window.matchMedia('(prefers-color-scheme: dark)').matches){document.documentElement.dataset.theme='sarein-dark';}else{document.documentElement.dataset.theme='sarein';}}catch(e){document.documentElement.dataset.theme='sarein';}})();`;
}

export default function ThemeToggle({ className = "" }: { className?: string }) {
  const [dark, setDark] = useState(
    () => typeof document !== "undefined" && document.documentElement.dataset.theme === "sarein-dark",
  );

  const toggle = () => {
    const next = dark ? "sarein" : "sarein-dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("sarein-theme", next); } catch { /* private mode */ }
    setDark(!dark);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "تغییر به حالت روشن" : "تغییر به حالت تاریک"}
      title={dark ? "حالت روشن" : "حالت تاریک"}
      className={`btn btn-ghost btn-square ${className}`}
    >
      <Icon name={dark ? "Sun" : "Moon"} size={19} />
    </button>
  );
}
