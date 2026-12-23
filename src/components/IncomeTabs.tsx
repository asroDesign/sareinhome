"use client";

import { useState } from "react";
import { RevenueAreaChart, type SeriesPoint } from "@/components/charts";
import { Delta, IconTile } from "@/components/ui";
import { formatNumber, formatMoney, toFa } from "@/lib/format";
import { growth } from "@/lib/series";

export type IncomeTab = { key: string; label: string; balanceLabel: string; data: SeriesPoint[]; money: boolean };

/** Sneat "Income / Expenses / Profit": pill tabs, balance row, area chart, footer ring. */
export default function IncomeTabs({ tabs, height = 232 }: { tabs: IncomeTab[]; height?: number }) {
  const [active, setActive] = useState(tabs[0].key);
  const tab = tabs.find((t) => t.key === active) ?? tabs[0];
  const show = (n: number) => (tab.money ? formatMoney(n) : toFa(formatNumber(n)));
  const [prev, now] = tab.data.slice(-2).map((d) => d.value);
  const change = growth(now, prev);
  const max = Math.max(...tab.data.map((d) => d.value), 1);
  const share = Math.round((now / max) * 100);

  return (
    <div>
      <div className="mb-6 flex flex-wrap gap-1" role="tablist" aria-label="نوع آمار">
        {tabs.map((t) => (
          <button key={t.key} type="button" role="tab" aria-selected={t.key === tab.key} onClick={() => setActive(t.key)} className={`btn ${t.key === tab.key ? "btn-primary" : "btn-ghost"}`}>
            {t.label}
          </button>
        ))}
      </div>
      <div className="mb-3 flex items-center gap-3">
        <IconTile icon="Wallet2" tone="primary" />
        <div>
          <div className="ds-body text-base-content/80">{tab.balanceLabel}</div>
          <div className="flex items-center gap-2 ds-body font-num text-base-content">
            {show(tab.data.reduce((s, d) => s + d.value, 0))}
            <Delta value={`${toFa(Math.abs(change))}٪`} up={change >= 0} />
          </div>
        </div>
      </div>
      <RevenueAreaChart data={tab.data} height={height} money={tab.money} name={tab.label} />
      <div className="mt-5 flex items-center justify-center gap-4">
        <div className="radial-progress shrink-0 text-primary shadow-[inset_0_0_0_4px_var(--color-base-300)]" style={{ "--value": share, "--size": "3rem", "--thickness": "4px" } as React.CSSProperties} role="progressbar" aria-valuenow={share} aria-label="سهم این ماه از بهترین ماه">
          <span className="text-2xs font-num text-base-content">{toFa(share)}٪</span>
        </div>
        <div>
          <div className="ds-body text-base-content">این ماه: <span className="font-num">{show(now)}</span></div>
          <div className="ds-small text-base-content/75">ماه قبل: <span className="font-num">{show(prev)}</span></div>
        </div>
      </div>
    </div>
  );
}
