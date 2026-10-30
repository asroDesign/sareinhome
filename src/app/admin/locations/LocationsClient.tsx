"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CurrencyInput } from "@/components/CurrencyInput";

type Prov = { id: number; name: string; slug: string };
type City = { id: number; name: string; slug: string; provinceId: number; provinceName: string };

export default function LocationsClient({ provinces, cities }: { provinces: Prov[]; cities: City[] }) {
  const router = useRouter();
  const [tab, setTab] = useState<"province" | "city" | "neighborhood">("neighborhood");
  const [busy, setBusy] = useState(false);

  // Province form
  const [pName, setPName] = useState(""); const [pSlug, setPSlug] = useState("");
  // City form
  const [cName, setCName] = useState(""); const [cSlug, setCSlug] = useState(""); const [cProv, setCProv] = useState(provinces[0]?.id ?? 0);
  // Neighborhood form
  const [nName, setNName] = useState(""); const [nSlug, setNSlug] = useState(""); const [nCity, setNCity] = useState(cities[0]?.id ?? 0); const [nAvg, setNAvg] = useState(0);

  const post = async (path: string, body: unknown) => {
    setBusy(true);
    try {
      const r = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const d = await r.json();
      if (!d.ok) alert(d.error ?? "خطا");
      else router.refresh();
      return d.ok;
    } finally { setBusy(false); }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="mb-3 flex gap-1">
        {(["province", "city", "neighborhood"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`rounded-lg px-3 py-1.5 text-xs font-bold ${tab === t ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-600"}`}>
            + {t === "province" ? "استان" : t === "city" ? "شهر" : "محله"}
          </button>
        ))}
      </div>

      {tab === "province" && (
        <div className="grid gap-2 md:grid-cols-[1fr_1fr_120px]">
          <input value={pName} onChange={(e) => setPName(e.target.value)} placeholder="نام استان" className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          <input value={pSlug} onChange={(e) => setPSlug(e.target.value)} placeholder="slug-en" className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono" />
          <button onClick={async () => { if (await post("/api/admin/locations/provinces", { name: pName, slug: pSlug })) { setPName(""); setPSlug(""); } }} disabled={busy || !pName || !pSlug} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-40">افزودن</button>
        </div>
      )}

      {tab === "city" && (
        <div className="grid gap-2 md:grid-cols-[1fr_1fr_200px_120px]">
          <input value={cName} onChange={(e) => setCName(e.target.value)} placeholder="نام شهر" className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          <input value={cSlug} onChange={(e) => setCSlug(e.target.value)} placeholder="slug-en" className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono" />
          <select value={cProv} onChange={(e) => setCProv(Number(e.target.value))} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
            {provinces.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <button onClick={async () => { if (await post("/api/admin/locations/cities", { name: cName, slug: cSlug, provinceId: cProv })) { setCName(""); setCSlug(""); } }} disabled={busy || !cName || !cSlug} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-40">افزودن</button>
        </div>
      )}

      {tab === "neighborhood" && (
        <div className="grid gap-2 md:grid-cols-[1fr_1fr_180px_180px_120px]">
          <input value={nName} onChange={(e) => setNName(e.target.value)} placeholder="نام محله" className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          <input value={nSlug} onChange={(e) => setNSlug(e.target.value)} placeholder="slug-en" className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono" />
          <select value={nCity} onChange={(e) => setNCity(Number(e.target.value))} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
            {cities.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.provinceName})</option>)}
          </select>
          <CurrencyInput value={nAvg} onValueChange={setNAvg} placeholder="میانگین قیمت هر متر (تومان)" className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-num" />
          <button onClick={async () => { if (await post("/api/admin/locations/neighborhoods", { name: nName, slug: nSlug, cityId: nCity, avgPrice: nAvg })) { setNName(""); setNSlug(""); setNAvg(0); } }} disabled={busy || !nName || !nSlug} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-40">افزودن</button>
        </div>
      )}
    </div>
  );
}
