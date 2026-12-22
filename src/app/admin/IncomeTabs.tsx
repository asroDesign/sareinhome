"use client";

import { useState } from "react";
import { RevenueAreaChart, type SeriesPoint } from "@/components/charts";

/** Sneat "Income / Expenses / Profit" tabbed card, fed with real series. */
export default function IncomeTabs({
  income, bookings, orders, height = 220,
}: {
  income: SeriesPoint[];
  bookings: SeriesPoint[];
  orders: SeriesPoint[];
  height?: number;
}) {
  const tabs = [
    { key: "income", label: "درآمد", data: income, money: true, name: "درآمد" },
    { key: "bookings", label: "رزروها", data: bookings, money: false, name: "رزرو" },
    { key: "orders", label: "سفارش‌ها", data: orders, money: false, name: "سفارش" },
  ] as const;
  const [active, setActive] = useState<(typeof tabs)[number]["key"]>("income");
  const current = tabs.find((t) => t.key === active)!;

  return (
    <div>
      <div className="mb-4 flex gap-1 rounded-lg bg-base-200/60 p-1" role="tablist" aria-label="نوع آمار">
        {tabs.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={active === t.key}
            onClick={() => setActive(t.key)}
            className={`flex-1 rounded-md px-3 py-1.5 ds-small font-semibold transition ${
              active === t.key ? "bg-primary text-primary-content shadow-sm" : "text-base-content/60 hover:text-base-content"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <RevenueAreaChart data={current.data} height={height} money={current.money} name={current.name} />
    </div>
  );
}
