"use client";

import { useMemo, useState } from "react";
import { toFa } from "@/lib/format";
import { Icon, type IconProps, resolveIconName } from "@/components/Icon";
import { SelectInput, TextInput } from "@/components/forms";

type Feat = { id: number; key: string; label: string; groupName: string; icon: string | null };
type Cat = { id: number; name: string; slug: string; icon: string | null; features: number[] };

// The page keeps its own copy of the data. Each change is applied at once and sent to the API;
// router.refresh() is not used because it re-fetches every prefetched admin route (about 25 requests).
export default function FeaturesManager({ features: initialFeatures, categories: initialCategories }: { features: Feat[]; categories: Cat[] }) {
  const [features, setFeatures] = useState<Feat[]>(initialFeatures);
  const [categories, setCategories] = useState<Cat[]>(initialCategories);
  const [activeCat, setActiveCat] = useState<number>(initialCategories[0]?.id ?? 0);
  const [error, setError] = useState("");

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

  const setCatFeatures = (catId: number, update: (current: number[]) => number[]) => {
    setCategories((list) => list.map((c) => (c.id === catId ? { ...c, features: update(c.features) } : c)));
  };

  const post = async (body: Record<string, unknown>) => {
    const r = await fetch("/api/admin/features/link", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    return r.ok;
  };

  const toggle = async (featureId: number) => {
    if (!activeCat) return;
    const wasLinked = linked.has(featureId);
    setError("");
    setCatFeatures(activeCat, (cur) => (wasLinked ? cur.filter((id) => id !== featureId) : [...cur, featureId]));
    const ok = await post({ categoryId: activeCat, featureId, action: wasLinked ? "unlink" : "link" });
    if (!ok) {
      setCatFeatures(activeCat, (cur) => (wasLinked ? [...cur, featureId] : cur.filter((id) => id !== featureId)));
      setError("ذخیره نشد. دوباره تلاش کنید.");
    }
  };

  const addFeature = async () => {
    if (!nfKey.trim() || !nfLabel.trim()) return;
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/admin/features", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: nfKey.trim(), label: nfLabel.trim(), groupName: nfGroup.trim() || "عمومی", icon: nfIcon || null }),
      });
      const d = await r.json();
      if (d.ok && d.feature) {
        const row = d.feature as { id: number; key: string; label: string; groupName: string; icon: string | null };
        setFeatures((list) => [...list, { id: row.id, key: row.key, label: row.label, groupName: row.groupName, icon: row.icon }]);
        setNfKey(""); setNfLabel(""); setNfIcon("House2");
      } else setError(d.error ?? "خطا");
    } finally { setBusy(false); }
  };

  const removeFeature = async (id: number) => {
    if (!confirm("این امکان حذف شود؟ از تمام دسته‌ها نیز حذف می‌شود.")) return;
    setError("");
    const before = features;
    const beforeCats = categories;
    setFeatures((list) => list.filter((f) => f.id !== id));
    setCategories((list) => list.map((c) => ({ ...c, features: c.features.filter((x) => x !== id) })));
    const r = await fetch(`/api/admin/features/${id}`, { method: "DELETE" });
    if (!r.ok) {
      setFeatures(before);
      setCategories(beforeCats);
      setError("حذف انجام نشد.");
    }
  };

  const bulk = async (action: "link" | "unlink") => {
    if (!activeCat) return;
    setError("");
    const before = categories;
    setCatFeatures(activeCat, () => (action === "link" ? features.map((f) => f.id) : []));
    const ok = await post({ categoryId: activeCat, all: true, action });
    if (!ok) { setCategories(before); setError("ذخیره نشد. دوباره تلاش کنید."); }
  };
  const selectAll = () => bulk("link");
  const clearAll = () => {
    if (!confirm("همه امکانات از این دسته حذف شود؟")) return;
    bulk("unlink");
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
      {/* Categories sidebar */}
      <div>
        <div className="mb-2 text-xs font-medium text-base-content/60">انتخاب دسته</div>
        <div className="max-h-[70vh] space-y-1 overflow-y-auto rounded-box shadow-md bg-base-100 p-2">
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setActiveCat(c.id)}
              className={`flex w-full items-center justify-between rounded-field px-3 py-2 text-right text-xs transition ${
                activeCat === c.id ? "bg-primary/10 font-medium text-primary" : "hover:bg-base-200/60"
              }`}
            >
              <span className="flex items-center gap-2">
                <Icon name={resolveIconName(c.icon, "House2")} size={16} className="shrink-0 text-primary" />
                {c.name}
              </span>
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-2xs font-medium text-primary font-num">
                {toFa(c.features.length)}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Features grid */}
      <div className="space-y-4">
        {error ? <div role="alert" className="rounded-box bg-error/10 p-3 text-xs text-error">{error}</div> : null}

        {/* Add-new form */}
        <div className="rounded-box border border-dashed border-primary/30 bg-primary/10 p-4">
          <div className="mb-2 text-xs font-medium text-primary">+ افزودن امکان جدید</div>
          <div className="grid gap-2 md:grid-cols-[170px_1fr_1fr_1fr_120px]">
            <label className="flex items-center gap-2"><Icon name={nfIcon} size={17} className="text-primary" /><SelectInput aria-label="آیکن امکان" value={nfIcon} onChange={(e) => setNfIcon(e.target.value as IconProps["name"])} className=" w-full"><option value="House2">خانه</option><option value="BedDouble">اتاق خواب</option><option value="Bath">سرویس</option><option value="Ruler">متراژ</option><option value="MapPin">موقعیت</option><option value="Car">پارکینگ</option><option value="Building2">ساختمان</option><option value="BadgeCheck">تأییدشده</option></SelectInput></label>
            <TextInput value={nfKey} onChange={(e) => setNfKey(e.target.value)} placeholder="key-en" className=" font-mono" />
            <TextInput value={nfLabel} onChange={(e) => setNfLabel(e.target.value)} placeholder="عنوان فارسی" className="" />
            <TextInput value={nfGroup} onChange={(e) => setNfGroup(e.target.value)} placeholder="گروه (مثلاً ساختمان)" className="" />
            <button onClick={addFeature} disabled={busy || !nfKey || !nfLabel} className="btn btn-primary btn-sm"><Icon name="Add" size={16} /> افزودن</button>
          </div>
        </div>

        {activeCatObj ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-box bg-base-200 p-3">
              <div className="text-sm">
                <span className="font-medium text-base-content">دسته انتخاب شده:</span>{" "}
                <span className="rounded-full bg-base-100 px-3 py-1 text-xs font-medium text-primary">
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
                  <div className="mb-2 text-xs font-medium text-base-content/60">{groupName}</div>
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
                                ? "border-primary/50 bg-primary/10 text-primary"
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
