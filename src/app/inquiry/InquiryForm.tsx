"use client";

import Link from "next/link";
import { useState } from "react";
import { formatPrice, toFa } from "@/lib/format";
import { JalaliRangePicker } from "@/components/JalaliDatePicker";

type City = { id: number; name: string; provinceName: string };
type Response = {
  resp: {
    id: number;
    propertyId: number;
    hostName: string;
    hostPhone: string;
    offerPrice: number;
    message: string | null;
    status: string;
  };
  prop: {
    id: number;
    slug: string;
    title: string;
    coverImage: string | null;
    area: number | null;
    rooms: number | null;
    dailyPrice: number | null;
  } | null;
};

export default function InquiryForm({ cities }: { cities: City[] }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [cityId, setCityId] = useState(cities[0]?.id ?? 0);
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState(2);
  const [budget, setBudget] = useState(0);
  const [needs, setNeeds] = useState("");
  const [loading, setLoading] = useState(false);
  const [inquiryId, setInquiryId] = useState<number | null>(null);
  const [notified, setNotified] = useState(0);
  const [responses, setResponses] = useState<Response[]>([]);
  const [polling, setPolling] = useState(false);

  const submit = async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requesterName: name,
          requesterPhone: phone,
          cityId,
          checkIn,
          checkOut,
          guests,
          budget: budget || undefined,
          needs: needs || undefined,
        }),
      });
      const d = await r.json();
      if (d.ok) {
        setInquiryId(d.id);
        setNotified(d.notified);
        setPolling(true);
        // Poll responses
        const load = async () => {
          const res = await fetch(`/api/inquiries?id=${d.id}`);
          const dd = await res.json();
          if (dd.ok) setResponses(dd.responses);
        };
        load();
        const t = setInterval(load, 3000);
        setTimeout(() => { clearInterval(t); setPolling(false); }, 15000);
      } else {
        alert(d.error ?? "خطا");
      }
    } finally {
      setLoading(false);
    }
  };

  if (inquiryId) {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-emerald-200 bg-gradient-to-l from-emerald-50 to-teal-50 p-6 text-center">
          <div className="text-4xl">📡</div>
          <div className="mt-3 text-lg font-extrabold text-emerald-800">
            درخواست شما به {toFa(notified)} میزبان ارسال شد
          </div>
          <div className="mt-1 text-xs text-emerald-700">
            کد پیگیری: #{toFa(inquiryId)} — منتظر پاسخ‌ها بمانید
            {polling ? " ⏳" : ""}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold text-slate-900">پیشنهادات دریافتی ({toFa(responses.length)})</h2>
            {polling ? <span className="animate-pulse text-xs text-emerald-600">در حال دریافت...</span> : null}
          </div>
          {responses.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
              هنوز پاسخی دریافت نشده. لطفاً چند لحظه صبر کنید.
            </div>
          ) : (
            <div className="space-y-3">
              {responses.map((r) => (
                <div key={r.resp.id} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 hover:bg-slate-50">
                  <div className="h-20 w-24 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                    {r.prop?.coverImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.prop.coverImage} alt="" className="h-full w-full object-cover" />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="line-clamp-1 text-sm font-bold text-slate-800">{r.prop?.title ?? "—"}</div>
                    <div className="text-[11px] text-slate-500">{r.resp.message}</div>
                    <div className="mt-1 text-xs font-num text-slate-600">
                      📐 {toFa(r.prop?.area ?? 0)} متر • 🛏 {toFa(r.prop?.rooms ?? 0)} خواب
                    </div>
                  </div>
                  <div className="text-left">
                    <div className="text-sm font-extrabold text-emerald-700 font-num">{formatPrice(r.resp.offerPrice)}</div>
                    <div className="text-[10px] text-slate-500">هر شب</div>
                    {r.prop ? (
                      <Link href={`/properties/${r.prop.slug}`} className="mt-2 inline-block rounded-lg bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white">
                        رزرو
                      </Link>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6">
      <div className="grid gap-4 md:grid-cols-2">
        <label className="block">
          <span className="mb-2 block text-xs font-bold text-slate-700">شهر مقصد</span>
          <select value={cityId} onChange={(e) => setCityId(Number(e.target.value))} className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm">
            {cities.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.provinceName})</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-2 block text-xs font-bold text-slate-700">تعداد نفرات: {toFa(guests)}</span>
          <input type="range" min={1} max={20} value={guests} onChange={(e) => setGuests(Number(e.target.value))} className="w-full accent-emerald-600" />
        </label>
        <label className="block md:col-span-2">
          <span className="mb-2 block text-xs font-bold text-slate-700">📅 تاریخ ورود و خروج (شمسی)</span>
          <JalaliRangePicker from={checkIn} to={checkOut} onChange={(f, t) => { setCheckIn(f); setCheckOut(t); }} />
        </label>
        <label className="block">
          <span className="mb-2 block text-xs font-bold text-slate-700">بودجه هر شب (تومان)</span>
          <input type="number" value={budget || ""} onChange={(e) => setBudget(Number(e.target.value) || 0)} placeholder="مثلاً ۵٬۰۰۰٬۰۰۰" className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-num" />
        </label>
        <label className="block">
          <span className="mb-2 block text-xs font-bold text-slate-700">امکانات مورد نیاز</span>
          <input value={needs} onChange={(e) => setNeeds(e.target.value)} placeholder="مثلاً استخر، ویو دریا، آسانسور" className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm" />
        </label>
        <label className="block">
          <span className="mb-2 block text-xs font-bold text-slate-700">نام و نام خانوادگی</span>
          <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm" />
        </label>
        <label className="block">
          <span className="mb-2 block text-xs font-bold text-slate-700">شماره تماس</span>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="09xxxxxxxxx" className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-num" />
        </label>
      </div>
      <button
        onClick={submit}
        disabled={!name || !phone || !checkIn || !checkOut || loading}
        className="mt-5 w-full rounded-xl bg-gradient-to-l from-emerald-600 to-teal-600 py-3 text-sm font-bold text-white shadow-sm disabled:opacity-40 hover:shadow-md"
      >
        {loading ? "در حال ارسال..." : "📡 ارسال استعلام به میزبانان"}
      </button>
    </div>
  );
}
