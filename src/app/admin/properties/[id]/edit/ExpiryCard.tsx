"use client";

import { useState } from "react";
import RenewListingModal from "../../RenewListingModal";
import { formatJalali } from "@/lib/jalali";
import { toFa } from "@/lib/format";

export default function ExpiryCard({ id, title, expiresAt, status }: { id: number; title: string; expiresAt: string | null; status: string }) {
  const [open, setOpen] = useState(false);
  const expired = status === "expired";
  return (
    <div className="rounded-2xl border border-base-300 bg-base-100 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-sm font-extrabold text-base-content">مهلت آگهی</div>
          <div className="mt-1 text-xs text-base-content/60">
            انقضای فعلی: <b className="font-num text-base-content">{expiresAt ? formatJalali(expiresAt) : "بدون انقضا"}</b>
            {expired ? <span className="font-bold text-error"> — منقضی شده</span> : null}
            {status === "archived" || status === "expired" ? <span className="text-warning"> — تمدید، آگهی را دوباره منتشر می‌کند.</span> : null}
          </div>
          <p className="mt-1 text-[11px] leading-5 text-base-content/50">تمدید مستقل از پکیج است؛ پکیج فقط هنگام ساخت آگهی مدت اولیه را تعیین می‌کند.</p>
        </div>
        {status === "published" || status === "archived" || status === "expired" ? (
          <button onClick={() => setOpen(true)} className="btn btn-primary btn-sm">تمدید مهلت</button>
        ) : null}
      </div>
      {open ? <RenewListingModal id={id} title={title} currentExpiresAt={expiresAt} status={status} onClose={() => setOpen(false)} /> : null}
    </div>
  );
}

export function RenewalHistory({ rows }: { rows: { id: number; previousExpiresAt: Date | null; newExpiresAt: Date; days: number | null; reason: string | null; createdAt: Date }[] }) {
  if (!rows.length) return null;
  return (
    <div className="rounded-2xl border border-base-300 bg-base-100 p-4">
      <div className="text-sm font-extrabold text-base-content">سابقه تمدیدها</div>
      <ul className="mt-3 space-y-2">
        {rows.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-base-content/70">
            <span className="font-num">{formatJalali(r.createdAt, { withTime: true })}</span>
            <span>از <b className="font-num">{r.previousExpiresAt ? formatJalali(r.previousExpiresAt) : "بدون انقضا"}</b> به <b className="font-num text-success">{formatJalali(r.newExpiresAt)}</b></span>
            {r.days ? <span className="badge badge-outline badge-xs">{toFa(r.days)} روز</span> : null}
            {r.reason ? <span className="text-base-content/50">— {r.reason}</span> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
