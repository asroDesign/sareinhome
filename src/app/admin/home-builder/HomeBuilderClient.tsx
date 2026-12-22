"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { Spinner } from "@/components/Loading";
import { toFa } from "@/lib/format";
import { SelectInput, TextInput } from "@/components/forms";

type Block = {
  id: number;
  kind: string;
  title: string;
  subtitle: string;
  sortOrder: number;
  isActive: boolean;
  props: Record<string, unknown>;
};

const KIND_META: Record<string, { label: string; color: string; description: string }> = {
  hero: { label: "بنر اصلی (Hero)", color: "from-success to-secondary", description: "عنوان بزرگ + کادر جستجو + آمار" },
  "category-grid": { label: "شبکه دسته‌بندی‌ها", color: "from-info to-primary", description: "نمایش کاشی‌های دسته‌ها" },
  "featured-list": { label: "آگهی‌های ویژه", color: "from-accent to-warning", description: "کاروسل آگهی‌های ویژه" },
  "latest-list": { label: "جدیدترین آگهی‌ها", color: "from-info to-primary", description: "لیست آخرین آگهی‌های ثبت شده" },
  cta: { label: "کارت‌های CTA", color: "from-error to-warning", description: "سه کارت اکشن (نقشه، تخمین قیمت و ...)" },
  why: { label: "چرا ما (Why)", color: "from-error to-warning", description: "معرفی مزیت‌های سامانه" },
  blog: { label: "آخرین مقالات بلاگ", color: "bg-neutral bg-neutral", description: "کارت مقالات جدید بلاگ" },
  faq: { label: "سوالات متداول", color: "from-secondary to-success", description: "لیست FAQ در قالب آکاردئون" },
  html: { label: "HTML سفارشی", color: "bg-neutral bg-neutral", description: "یک بلاک HTML آزاد" },
  banner: { label: "بنر تبلیغاتی", color: "from-info to-error", description: "بنر تصویری با CTA" },
  stats: { label: "آمار و ارقام", color: "from-success to-secondary", description: "کارت‌های عددی (تعداد آگهی و ...)" },
};

const ALL_KINDS = Object.keys(KIND_META);

export default function HomeBuilderClient({ initialBlocks }: { initialBlocks: Block[] }) {
  const router = useRouter();
  const [blocks, setBlocks] = useState<Block[]>(initialBlocks);
  const [busy, setBusy] = useState<number | "add" | null>(null);
  const [addKind, setAddKind] = useState("hero");

  const patch = async (id: number, data: Partial<Block>) => {
    setBusy(id);
    setBlocks((b) => b.map((x) => (x.id === id ? { ...x, ...data } : x)));
    try {
      await fetch(`/api/admin/home-blocks/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
    } finally { setBusy(null); }
  };

  const remove = async (id: number) => {
    if (!confirm("این بلاک حذف شود؟")) return;
    setBusy(id);
    try {
      await fetch(`/api/admin/home-blocks/${id}`, { method: "DELETE" });
      setBlocks(blocks.filter((b) => b.id !== id));
      router.refresh();
    } finally { setBusy(null); }
  };

  const move = async (id: number, dir: -1 | 1) => {
    const sorted = [...blocks].sort((a, b) => a.sortOrder - b.sortOrder);
    const idx = sorted.findIndex((b) => b.id === id);
    const swap = sorted[idx + dir];
    if (!swap) return;
    await Promise.all([
      patch(id, { sortOrder: swap.sortOrder }),
      patch(swap.id, { sortOrder: sorted[idx].sortOrder }),
    ]);
    router.refresh();
  };

  const addBlock = async () => {
    setBusy("add");
    try {
      const nextOrder = Math.max(0, ...blocks.map((b) => b.sortOrder)) + 10;
      const meta = KIND_META[addKind];
      const r = await fetch("/api/admin/home-blocks", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: addKind, title: meta?.label ?? addKind, sortOrder: nextOrder, isActive: true, props: {} }),
      });
      const d = await r.json();
      if (d.ok) {
        setBlocks([...blocks, { ...d.block, title: d.block.title ?? "", subtitle: d.block.subtitle ?? "" }]);
        router.refresh();
      }
    } finally { setBusy(null); }
  };

  const sorted = [...blocks].sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <div className="space-y-4">
      {/* Add block form */}
      <div className="rounded-2xl border border-success/30 bg-success/10 p-4">
        <div className="mb-2 flex items-center gap-2 text-sm font-bold text-success">
          <Icon name="AddSquare" size={16} color="#059669" variant="Bold" />
          افزودن بلاک جدید
        </div>
        <div className="flex flex-wrap gap-2">
          <SelectInput value={addKind} onChange={(e) => setAddKind(e.target.value)} className="flex-1">
            {ALL_KINDS.map((k) => (
              <option key={k} value={k}>{KIND_META[k].label}</option>
            ))}
          </SelectInput>
          <button onClick={addBlock} disabled={busy === "add"} className="flex items-center gap-2 rounded-lg bg-success px-4 py-2 text-sm font-bold text-white disabled:opacity-40">
            {busy === "add" ? <Spinner size={14} /> : <Icon name="Add" size={14} color="white" />}
            افزودن
          </button>
        </div>
      </div>

      {/* Blocks list */}
      {sorted.map((b, idx) => {
        const meta = KIND_META[b.kind] ?? { label: b.kind, color: "bg-neutral bg-neutral", description: "" };
        return (
          <div key={b.id} className={`overflow-hidden rounded-2xl border ${b.isActive ? "border-base-300 bg-base-100" : "border-dashed border-base-300 bg-base-200/60 opacity-60"}`}>
            <div className={`bg-gradient-to-l ${meta.color} px-4 py-3 text-white`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/20 text-xs font-extrabold font-num">{toFa(idx + 1)}</span>
                  <div>
                    <div className="text-sm font-extrabold">{meta.label}</div>
                    <div className="text-[10px] opacity-80">{meta.description}</div>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => move(b.id, -1)} disabled={busy !== null || idx === 0} className="grid h-8 w-8 place-items-center rounded-lg bg-white/15 hover:bg-white/25 disabled:opacity-30" title="بالا">
                    <Icon name="ArrowUp2" size={14} color="white" />
                  </button>
                  <button onClick={() => move(b.id, 1)} disabled={busy !== null || idx === sorted.length - 1} className="grid h-8 w-8 place-items-center rounded-lg bg-white/15 hover:bg-white/25 disabled:opacity-30" title="پایین">
                    <Icon name="ArrowDown2" size={14} color="white" />
                  </button>
                  <button onClick={() => patch(b.id, { isActive: !b.isActive })} disabled={busy === b.id} className={`grid h-8 w-8 place-items-center rounded-lg ${b.isActive ? "bg-white/25" : "bg-error"} hover:bg-white/35`} title={b.isActive ? "غیرفعال" : "فعال"}>
                    <Icon name={b.isActive ? "Eye" : "EyeSlash"} size={14} color="white" />
                  </button>
                  <button onClick={() => remove(b.id)} disabled={busy === b.id} className="grid h-8 w-8 place-items-center rounded-lg bg-error/60 hover:bg-error" title="حذف">
                    <Icon name="Trash" size={14} color="white" />
                  </button>
                </div>
              </div>
            </div>
            <div className="grid gap-3 p-4 md:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-[11px] font-bold text-base-content">عنوان</span>
                <TextInput value={b.title} onChange={(e) => setBlocks(blocks.map((x) => x.id === b.id ? { ...x, title: e.target.value } : x))} onBlur={(e) => patch(b.id, { title: e.target.value })} className="w-full" />
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] font-bold text-base-content">توضیحات</span>
                <TextInput value={b.subtitle} onChange={(e) => setBlocks(blocks.map((x) => x.id === b.id ? { ...x, subtitle: e.target.value } : x))} onBlur={(e) => patch(b.id, { subtitle: e.target.value })} className="w-full" />
              </label>
            </div>
          </div>
        );
      })}
      {sorted.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-base-300 bg-base-100 p-12 text-center">
          <Icon name="Element3" size={56} color="#cbd5e1" />
          <div className="mt-4 font-bold text-base-content">هنوز بلاکی اضافه نکرده‌اید</div>
        </div>
      ) : null}
    </div>
  );
}
