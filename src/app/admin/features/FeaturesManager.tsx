"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toFa } from "@/lib/format";
import { Icon, type IconProps, resolveIconName } from "@/components/Icon";
import { SelectInput, TextInput } from "@/components/forms";

type Feat = { id: number; key: string; label: string; groupName: string; icon: string | null };
type Cat = { id: number; name: string; slug: string; icon: string | null; features: number[] };

export default function FeaturesManager({ features, categories }: { features: Feat[]; categories: Cat[] }) {
  const router = useRouter();
  const [activeCat, setActiveCat] = useState<number>(categories[0]?.id ?? 0);
  const [busy, setBusy] = useState(false);

  // New feature form
  const [nfKey, setNfKey] = useState("");
  const [nfLabel, setNfLabel] = useState("");
  const [nfGroup, setNfGroup] = useState("عمومی");
  const [nfIcon, setNfIcon] = useState<IconProps["name"]>("House2");

  const groups = useMemo(() => {
    const map = new Map<string, Feat[]>();
    for (const f of features) {
      if (!map.has(f.groupName)) map.set(f.groupName, []);
      map.get(f.groupName)!.push(f);
    }
    return Array.from(map.entries());
  }, [features]);

  const activeCatObj = categories.find((c) => c.id === activeCat);
  const linked = new Set(activeCatObj?.features ?? []);

  const toggle = async (featureId: number) => {
    if (!activeCat) return;
    setBusy(true);
    try {
      await fetch("/api/admin/features/link", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categoryId: activeCat, featureId, action: linked.has(featureId) ? "unlink" : "link" }),
      });
      router.refresh();
    } finally { setBusy(false); }
  };

  const addFeature = async () => {
    if (!nfKey.trim() || !nfLabel.trim()) return;
    setBusy(true);
    try {
      const r = await fetch("/api/admin/features", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: nfKey.trim(), label: nfLabel.trim(), groupName: nfGroup.trim() || "عمومی", icon: nfIcon || null }),
      });
      const d = await r.json();
      if (d.ok) {
        setNfKey(""); setNfLabel(""); setNfIcon("House2");
        router.refresh();
      } else alert(d.error ?? "خطا");
    } finally { setBusy(false); }
  };

  const removeFeature = async (id: number) => {
    if (!confirm("این امکان حذف شود؟ از تمام دسته‌ها نیز حذف می‌شود.")) return;
    setBusy(true);
    try {
      await fetch(`/api/admin/features/${id}`, { method: "DELETE" });
      router.refresh();
    } finally { setBusy(false); }
  };

  const selectAll = async () => {
    setBusy(true);
    try {
      await fetch("/api/admin/features/link", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categoryId: activeCat, all: true, action: "link" }),
      });
      router.refresh();
    } finally { setBusy(false); }
  };
  const clearAll = async () => {
    if (!confirm("همه امکانات از این دسته حذف شود؟")) return;
    setBusy(true);
    try {
      await fetch("/api/admin/features/link", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categoryId: activeCat, all: true, action: "unlink" }),
      });
      router.refresh();
    } finally { setBusy(false); }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
      {/* Categories sidebar */}
      <div>
        <div className="mb-2 text-xs font-bold text-base-content/60">انتخاب دسته</div>
        <div className="max-h-[70vh] space-y-1 overflow-y-auto rounded-xl border border-base-300 bg-base-100 p-2">
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setActiveCat(c.id)}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-right text-xs transition ${
                activeCat === c.id ? "bg-success/10 font-bold text-success" : "hover:bg-base-200/60"
              }`}
            >
              <span className="flex items-center gap-2">
                <Icon name={resolveIconName(c.icon, "House2")} size={16} className="shrink-0 text-primary" />
                {c.name}
              </span>
              <span className="rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-bold text-success font-num">
                {toFa(c.features.length)}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Features grid */}
      <div className="space-y-4">
        {/* Add-new form */}
        <div className="rounded-2xl border border-dashed border-success/30 bg-success/10 p-4">
          <div className="mb-2 text-xs font-bold text-success">+ افزودن امکان جدید</div>
          <div className="grid gap-2 md:grid-cols-[170px_1fr_1fr_1fr_120px]">
            <label className="flex items-center gap-2"><Icon name={nfIcon} size={17} className="text-primary" /><SelectInput aria-label="آیکن امکان" value={nfIcon} onChange={(e) => setNfIcon(e.target.value as IconProps["name"])} className="select-bordered select-sm w-full"><option value="House2">خانه</option><option value="BedDouble">اتاق خواب</option><option value="Bath">سرویس</option><option value="Ruler">متراژ</option><option value="MapPin">موقعیت</option><option value="Car">پارکینگ</option><option value="Building2">ساختمان</option><option value="BadgeCheck">تأییدشده</option></SelectInput></label>
            <TextInput value={nfKey} onChange={(e) => setNfKey(e.target.value)} placeholder="key-en" className="input-bordered input-sm font-mono" />
            <TextInput value={nfLabel} onChange={(e) => setNfLabel(e.target.value)} placeholder="عنوان فارسی" className="input-bordered input-sm" />
            <TextInput value={nfGroup} onChange={(e) => setNfGroup(e.target.value)} placeholder="گروه (مثلاً ساختمان)" className="input-bordered input-sm" />
            <button onClick={addFeature} disabled={busy || !nfKey || !nfLabel} className="btn btn-primary btn-sm"><Icon name="Add" size={16} /> افزودن</button>
          </div>
        </div>

        {activeCatObj ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-base-200 p-3">
              <div className="text-sm">
                <span className="font-bold text-base-content">دسته انتخاب شده:</span>{" "}
                <span className="rounded-full bg-base-100 px-3 py-1 text-xs font-bold text-success">
                  <Icon name={resolveIconName(activeCatObj.icon, "House2")} size={15} className="inline align-[-3px]" /> {activeCatObj.name}
                </span>
              </div>
              <div className="flex gap-2">
                <button onClick={selectAll} disabled={busy} className="btn btn-primary btn-xs"><Icon name="TickCircle" size={14} /> انتخاب همه</button>
                <button onClick={clearAll} disabled={busy} className="btn btn-ghost btn-xs">پاک‌کردن همه</button>
              </div>
            </div>

            <div className="space-y-4">
              {groups.map(([groupName, items]) => (
                <div key={groupName}>
                  <div className="mb-2 text-[11px] font-bold text-base-content/60">{groupName}</div>
                  <div className="flex flex-wrap gap-2">
                    {items.map((f) => {
                      const isLinked = linked.has(f.id);
                      return (
                        <div key={f.id} className="group relative">
                          <button
                            onClick={() => toggle(f.id)}
                            disabled={busy}
                            className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                              isLinked
                                ? "border-success/50 bg-success/10 text-success"
                                : "border-base-300 text-base-content/60 hover:bg-base-200/60"
                            }`}
                          >
                            {isLinked ? <Icon name="TickCircle" size={14} className="shrink-0" /> : null} {f.icon ? <Icon name={resolveIconName(f.icon)} size={14} className="shrink-0" /> : null} {f.label}
                          </button>
                          <button
                            onClick={() => removeFeature(f.id)}
                            className="btn btn-error btn-xs absolute -top-1 -left-1 hidden h-5 w-5 min-h-0 items-center justify-center rounded-full p-0 text-white group-hover:flex"
                            title="حذف کامل"
                          >
                            <Icon name="CloseSquare" size={12} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
