"use client";

import { useEffect, useState } from "react";
import { toFa } from "@/lib/format";

export default function InquiryCountdown({ expiresAt, windowMinutes }: { expiresAt: string; windowMinutes: number }) {
  const [remaining, setRemaining] = useState("");
  useEffect(() => {
    const tick = () => {
      const ms = new Date(expiresAt).getTime() - Date.now();
      if (ms <= 0) { setRemaining("پایان یافته"); return; }
      const m = Math.floor(ms / 60000);
      const s = Math.floor((ms % 60000) / 1000);
      setRemaining(`${toFa(m)}:${toFa(String(s).padStart(2, "0"))}`);
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [expiresAt]);

  return (
    <div className="flex items-center justify-between rounded-box border border-warning/30 bg-warning/10 px-4 py-3 text-sm font-medium text-warning">
      <span>مهلت پاسخ به این استعلام (حداکثر {toFa(windowMinutes)} دقیقه)</span>
      <span className="font-num">{remaining}</span>
    </div>
  );
}
