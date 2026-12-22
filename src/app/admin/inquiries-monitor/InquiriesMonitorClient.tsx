"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Icon } from "@/components/Icon";
import { formatPrice, toFa } from "@/lib/format";
import { formatJalali } from "@/lib/jalali";

type Inquiry = {
  i: {
    id: number; requesterName: string; requesterPhone: string;
    checkIn: string; checkOut: string; guests: number; budget: number | null;
    needs: string | null; notifiedCount: number; status: string; createdAt: string; expiresAt: string;
  };
  cityName: string | null;
  responsesCount: number;
  minOffer: number | null;
  maxOffer: number | null;
  remainingMs: number;
  isOpen: boolean;
};

type Response = {
  r: {
    id: number; inquiryId: number; hostName: string; hostPhone: string;
    offerPrice: number; message: string | null; status: string; createdAt: string; expiresAt: string | null;
  };
  propTitle: string | null;
  propSlug: string | null;
  remainingMs: number | null;
};

type MonitorData = {
  inquiries: Inquiry[];
  responses: Response[];
  stats: { open: number; expired: number; total: number; totalResponses: number; totalNotified: number; smsTotal: number };
  generatedAt: string;
};

export default function InquiriesMonitorClient() {
  const searchParams = useSearchParams();
  const [data, setData] = useState<MonitorData | null>(null);
  const [activeId, setActiveId] = useState<number | null>(() => Number(searchParams.get("id")) || null);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const load = async () => {
    try {
      const r = await fetch("/api/admin/inquiries-monitor", { cache: "no-store" });
      const d = await r.json();
      if (d.ok) {
        setData(d);
        setLastUpdate(new Date());
      }
    } catch {}
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, []);

  if (!data) {
    return (
      <div className="grid h-64 place-items-center rounded-2xl border border-base-300 bg-base-100">
        <div className="text-sm text-base-content/60">در حال دریافت اطلاعات لحظه‌ای...</div>
      </div>
    );
  }

  const s = data.stats;
  const responsesByInquiry = new Map<number, Response[]>();
  for (const r of data.responses) {
    if (!responsesByInquiry.has(r.r.inquiryId)) responsesByInquiry.set(r.r.inquiryId, []);
    responsesByInquiry.get(r.r.inquiryId)!.push(r);
  }
  const active = activeId ? data.inquiries.find((x) => x.i.id === activeId) : data.inquiries[0];

  return (
    <>
      {/* KPI cards */}
      <div className="grid gap-3 md:grid-cols-6">
        <KPI i="MessageQuestion" l="کل استعلام‌ها" v={toFa(s.total)} c="from-success to-secondary" />
        <KPI i="Activity" l="در جریان (باز)" v={toFa(s.open)} c="from-error to-warning" pulse />
        <KPI i="Clock" l="منقضی‌شده" v={toFa(s.expired)} c="from-neutral to-neutral" />
        <KPI i="Send2" l="پاسخ‌های میزبان" v={toFa(s.totalResponses)} c="from-info to-primary" />
        <KPI i="Notification" l="اعلان به میزبان‌ها" v={toFa(s.totalNotified)} c="from-warning to-accent" />
        <KPI i="Sms" l="پیامک‌های استعلام" v={toFa(s.smsTotal)} c="from-info to-primary" />
      </div>

      {lastUpdate ? (
        <div className="mt-2 text-left text-[10px] text-base-content/50 font-num">
          آخرین بروزرسانی: {lastUpdate.toLocaleTimeString("fa-IR")} • هر ۵ ثانیه به‌روز می‌شود
        </div>
      ) : null}

      {/* Two-column live view */}
      <div className="mt-4 grid gap-4 lg:grid-cols-[380px_1fr]">
        {/* Inquiries list */}
        <div className="max-h-[75vh] overflow-y-auto rounded-2xl border border-base-300 bg-base-100">
          <div className="sticky top-0 border-b border-base-300 bg-base-100 p-3 text-xs font-bold text-base-content/60">
            <span className="inline-flex items-center gap-2"><Icon name="ClipboardText" size={15} /> لیست استعلام‌ها</span>
          </div>
          {data.inquiries.length === 0 ? (
            <div className="p-8 text-center text-xs text-base-content/60">استعلامی ثبت نشده</div>
          ) : (
            <div className="p-2">
              {data.inquiries.map((inq) => {
                const isActive = active?.i.id === inq.i.id;
                const isOpen = inq.i.status === "open";
                const hasResponses = inq.responsesCount > 0;
                return (
                  <button
                    key={inq.i.id}
                    onClick={() => setActiveId(inq.i.id)}
                    className={`mb-1 flex w-full flex-col rounded-xl border p-3 text-right transition ${
                      isActive ? "border-success/50 bg-success/10" : "border-base-300 hover:bg-base-200/60"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] font-bold text-base-content/60 font-num">#{toFa(inq.i.id)}</span>
                        {isOpen ? <span className="grid h-2 w-2 animate-pulse rounded-full bg-error"></span> : null}
                      </div>
                      <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${hasResponses ? "bg-success/10 text-success" : "bg-warning/10 text-warning"}`}>
                        {toFa(inq.responsesCount)} پاسخ
                      </span>
                    </div>
                    <div className="mt-1 line-clamp-1 text-xs font-bold text-base-content">{inq.i.requesterName}</div>
                    <div className="text-[10px] text-base-content/60 font-num">{inq.i.requesterPhone}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-1 text-[10px]">
                      {inq.isOpen ? (
                        <span className="inline-flex items-center gap-1 rounded bg-error/10 px-1.5 py-0.5 font-bold text-error font-num">
                          <Icon name="Clock" size={12} /> باقی‌مانده: {formatRemaining(new Date(inq.i.expiresAt).getTime() - now)}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded bg-base-200 px-1.5 py-0.5 font-bold text-base-content/60">
                          <Icon name="Clock" size={12} /> {inq.i.status === "expired" ? "منقضی‌شده" : "بسته"}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 rounded bg-base-200 px-1.5 py-0.5 text-base-content/70"><Icon name="MapPin" size={12} /> {inq.cityName ?? "—"}</span>
                      <span className="inline-flex items-center gap-1 rounded bg-base-200 px-1.5 py-0.5 text-base-content/70 font-num"><Icon name="People" size={12} /> {toFa(inq.i.guests)}</span>
                      {inq.i.budget ? <span className="inline-flex items-center gap-1 rounded bg-success/10 px-1.5 py-0.5 text-success font-num"><Icon name="MoneyRecive" size={12} /> {formatPrice(inq.i.budget)}</span> : null}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Detail panel */}
        <div className="rounded-2xl border border-base-300 bg-base-100">
          {!active ? (
            <div className="grid h-full place-items-center p-16">
              <div className="text-center text-base-content/50">
                <Icon name="Activity" size={56} color="#cbd5e1" />
                <div className="mt-3 text-sm">یک استعلام را انتخاب کنید</div>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-base-200">
              {/* Header */}
              <div className="bg-gradient-to-l bg-neutral bg-neutral p-6 text-white">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="text-[10px] opacity-70">استعلام #{toFa(active.i.id)}</div>
                    <div className="mt-1 text-lg font-extrabold">{active.i.requesterName}</div>
                    <div className="text-[11px] opacity-80 font-num">{active.i.requesterPhone}</div>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-[10px] font-bold ${active.isOpen ? "bg-error" : active.i.status === "expired" ? "bg-warning text-neutral" : "bg-success"}`}>
                    {active.isOpen ? <span className="inline-flex items-center gap-1"><Icon name="Activity" size={13} /> در جریان • {formatRemaining(new Date(active.i.expiresAt).getTime() - now)}</span> : active.i.status === "expired" ? <span className="inline-flex items-center gap-1"><Icon name="Clock" size={13} /> منقضی‌شده</span> : <span className="inline-flex items-center gap-1"><Icon name="TickCircle" size={13} /> بسته</span>}
                  </span>
                </div>
                <div className="mt-4 grid gap-2 text-xs md:grid-cols-4">
                  <InfoCell label="شهر" value={active.cityName ?? "—"} />
                  <InfoCell label="ورود" value={formatJalali(active.i.checkIn)} />
                  <InfoCell label="خروج" value={formatJalali(active.i.checkOut)} />
                  <InfoCell label="نفرات" value={toFa(active.i.guests) + " نفر"} />
                </div>
                {active.i.budget || active.i.needs ? (
                  <div className="mt-2 grid gap-2 text-xs md:grid-cols-2">
                    {active.i.budget ? <InfoCell label="بودجه" value={formatPrice(active.i.budget)} /> : <div />}
                    {active.i.needs ? <InfoCell label="نیازها" value={active.i.needs} /> : null}
                  </div>
                ) : null}
                <div className="mt-3 flex flex-wrap gap-4 text-[10px] opacity-80">
                  <span className="inline-flex items-center gap-1"><Icon name="Brodcast" size={12} /> اعلان به {toFa(active.i.notifiedCount)} میزبان</span>
                  <span className="inline-flex items-center gap-1"><Icon name="Calendar1" size={12} /> ثبت: {formatJalali(active.i.createdAt)}</span>
                  {active.responsesCount > 0 && active.minOffer ? (
                    <span className="font-bold text-success font-num">
                      <Icon name="MoneyRecive" size={12} /> قیمت پیشنهادی: {formatPrice(active.minOffer)} - {formatPrice(active.maxOffer ?? 0)}
                    </span>
                  ) : null}
                </div>
              </div>

              {/* Responses */}
              <div className="max-h-[50vh] overflow-y-auto p-4">
                <div className="mb-3 flex items-center gap-2 text-sm font-bold text-base-content">
                  <Icon name="Send2" size={16} color="#059669" variant="Bold" />
                  پاسخ‌های میزبانان ({toFa(responsesByInquiry.get(active.i.id)?.length ?? 0)})
                </div>
                {(responsesByInquiry.get(active.i.id) ?? []).length === 0 ? (
                  <div className="rounded-xl border border-dashed border-base-300 p-6 text-center text-xs text-base-content/60">
                    هنوز پاسخی دریافت نشده — منتظر باشید...
                  </div>
                ) : (
                  <div className="space-y-2">
                    {(responsesByInquiry.get(active.i.id) ?? []).map((r) => (
                      <div key={r.r.id} className="rounded-xl border border-base-300 bg-base-200/60 p-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-success to-secondary text-[10px] font-bold text-white">
                              {r.r.hostName[0]}
                            </div>
                            <div>
                              <div className="text-xs font-bold text-base-content">{r.r.hostName}</div>
                              <div className="text-[10px] text-base-content/60 font-num">{r.r.hostPhone}</div>
                            </div>
                          </div>
                          <div className="text-left">
                            <div className="text-sm font-extrabold text-success font-num">{formatPrice(r.r.offerPrice)}</div>
                            <div className="text-[9px] text-base-content/60">هر شب</div>
                          </div>
                        </div>
                        {r.propTitle ? (
                          <div className="mt-2 rounded-lg bg-base-100 p-2 text-[11px] text-base-content/70">
                            <Icon name="House2" size={13} className="ml-1 inline" /> <b>{r.propTitle}</b>
                          </div>
                        ) : null}
                        {r.r.message ? (
                          <div className="mt-2 rounded-lg bg-base-100 p-2 text-[11px] text-base-content/70">
                            <Icon name="Messages2" size={13} className="ml-1 inline" /> {r.r.message}
                          </div>
                        ) : null}
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-[9px] text-base-content/50">
                          <span>{formatJalali(r.r.createdAt, { withTime: true })}</span>
                          {r.r.status === "accepted" ? <span className="rounded-full bg-success/10 px-2 py-0.5 font-bold text-success">رزرو شده</span> : null}
                          {r.r.status === "expired" ? <span className="rounded-full bg-error/10 px-2 py-0.5 font-bold text-error">پیشنهاد منقضی شده</span> : null}
                          {r.r.status === "offered" && r.r.expiresAt ? <span className="rounded-full bg-warning/10 px-2 py-0.5 font-bold text-warning font-num">اعتبار پیشنهاد: {formatRemaining(new Date(r.r.expiresAt).getTime() - now)}</span> : null}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function KPI({ i, l, v, c, pulse }: { i: Parameters<typeof Icon>[0]["name"]; l: string; v: string; c: string; pulse?: boolean }) {
  return (
    <div className={`relative rounded-2xl bg-gradient-to-br ${c} p-4 text-white`}>
      {pulse ? <span className="absolute top-3 left-3 grid h-3 w-3 place-items-center"><span className="absolute h-3 w-3 animate-ping rounded-full bg-white/60"></span><span className="h-2 w-2 rounded-full bg-base-100"></span></span> : null}
      <div className="flex items-center justify-between">
        <Icon name={i} size={20} color="white" variant="Bold" />
        <span className="text-xs opacity-80">{l}</span>
      </div>
      <div className="mt-2 text-xl font-extrabold font-num">{v}</div>
    </div>
  );
}

function InfoCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-white/10 p-2 backdrop-blur">
      <div className="text-[9px] opacity-70">{label}</div>
      <div className="mt-0.5 text-[11px] font-bold font-num">{value}</div>
    </div>
  );
}


function formatRemaining(ms: number): string {
  if (ms <= 0) return "پایان یافته";
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return `${toFa(m)}:${toFa(String(s).padStart(2, "0"))}`;
}
