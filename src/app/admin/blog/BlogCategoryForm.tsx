"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function BlogCategoryForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!name.trim() || !slug.trim()) return;
    setBusy(true);
    try {
      const r = await fetch("/api/admin/blog/categories", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, slug }),
      });
      const d = await r.json();
      if (d.ok) {
        setName(""); setSlug("");
        router.refresh();
      } else alert(d.error ?? "خطا");
    } finally { setBusy(false); }
  };

  return (
    <div className="grid gap-2 md:grid-cols-[1fr_1fr_120px]">
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="نام دسته" className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
      <input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="slug-en" className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono" />
      <button onClick={submit} disabled={busy || !name || !slug} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-40">+ افزودن دسته</button>
    </div>
  );
}
