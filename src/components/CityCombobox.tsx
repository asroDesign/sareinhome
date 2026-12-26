"use client";

import { useId, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { normalizeSearch } from "@/lib/search-text";

export type CityOption = { name: string; slug: string; provinceName?: string };

/**
 * Live city search. Results narrow as the user types. Keyboard: ↑ ↓ to move, Enter to choose, Esc to close.
 * `value` is the selected city name ("" means all cities).
 */
export function CityCombobox({
  cities, value, onChange, placeholder = "جستجوی شهر...", className = "",
}: {
  cities: CityOption[];
  value: string;
  onChange: (name: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const listId = useId();
  const [query, setQuery] = useState<string | null>(null); // null = not typing; show the selected value
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);

  const shown = query ?? value;
  const matches = useMemo(() => {
    const q = normalizeSearch(query ?? "");
    const list = q ? cities.filter((c) => normalizeSearch(c.name).includes(q)) : cities;
    return list.slice(0, 50);
  }, [cities, query]);

  const choose = (name: string) => {
    onChange(name);
    setQuery(null);
    setOpen(false);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((i) => Math.min(i + 1, matches.length)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
    else if (e.key === "Enter" && open) {
      e.preventDefault();
      if (active === 0) choose("");
      else if (matches[active - 1]) choose(matches[active - 1].name);
    } else if (e.key === "Escape") { setOpen(false); setQuery(null); }
  };

  return (
    <div
      ref={wrapRef}
      className={`relative ${className}`}
      onBlur={(e) => { if (!wrapRef.current?.contains(e.relatedTarget as Node | null)) { setOpen(false); setQuery(null); } }}
    >
      <div className="flex items-center gap-2 rounded-field border border-base-300 bg-base-100 px-3 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/20">
        <Icon name="MapPin" size={15} className="shrink-0 text-base-content/60" />
        <input
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-label="انتخاب شهر"
          value={shown}
          placeholder={placeholder}
          onFocus={() => { setOpen(true); setActive(0); }}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); setActive(0); }}
          onKeyDown={onKeyDown}
          className="h-10 min-w-0 flex-1 bg-transparent text-sm text-base-content outline-none placeholder:text-base-content/50"
        />
        {value ? (
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => choose("")} aria-label="پاک‌کردن شهر" className="text-base-content/60 hover:text-base-content">
            <Icon name="CloseCircle" size={16} />
          </button>
        ) : null}
      </div>
      {open ? (
        <ul id={listId} role="listbox" className="absolute z-[500] mt-1 max-h-72 w-full overflow-y-auto rounded-box border border-base-300 bg-base-100 p-1 shadow-xl">
          <li
            role="option"
            aria-selected={active === 0}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => choose("")}
            className={`cursor-pointer rounded-field px-3 py-2 text-sm ${active === 0 ? "bg-primary/10 text-primary" : "hover:bg-base-200"}`}
          >
            همه شهرها
          </li>
          {matches.length === 0 ? (
            <li className="px-3 py-2 text-xs text-base-content/65">شهری با این نام پیدا نشد</li>
          ) : matches.map((c, i) => (
            <li
              key={c.slug}
              role="option"
              aria-selected={active === i + 1}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActive(i + 1)}
              onClick={() => choose(c.name)}
              className={`flex cursor-pointer items-center justify-between gap-2 rounded-field px-3 py-2 text-sm ${active === i + 1 ? "bg-primary/10 text-primary" : "hover:bg-base-200"}`}
            >
              <span>{c.name}</span>
              {c.provinceName && c.provinceName !== c.name ? <span className="text-2xs text-base-content/60">{c.provinceName}</span> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
