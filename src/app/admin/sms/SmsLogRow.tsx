"use client";

import { useState } from "react";
import { Badge } from "../_ui";
import { toFa } from "@/lib/format";
import { formatJalali } from "@/lib/jalali";
import type { smsLogs } from "@/db/schema";

type LogRow = typeof smsLogs.$inferSelect;

const STATUS_COLOR: Record<string, "green" | "rose" | "amber" | "slate" | "indigo"> = {
  sent: "green", failed: "rose", sandbox: "amber", skipped: "slate", queued: "indigo",
};

export default function SmsLogRow({ log }: { log: LogRow }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-2xl border border-base-300 bg-base-100 p-3 text-xs shadow-sm">
      <button onClick={() => setOpen((v) => !v)} className="flex w-full flex-wrap items-center gap-2 text-right">
        <Badge color={STATUS_COLOR[log.status] ?? "slate"}>{log.status}</Badge>
        <span className="font-bold">{log.provider}</span>
        <span className="text-base-content/70">{log.phone}</span>
        {log.template ? <span className="badge badge-outline badge-xs">{log.template}</span> : null}
        {log.providerMessageId ? <span className="text-[10px] text-base-content/50">ID: {log.providerMessageId}</span> : null}
        <span className="mr-auto text-[10px] text-base-content/50">{formatJalali(log.createdAt)}</span>
      </button>
      <p className="mt-1 whitespace-pre-wrap leading-5 text-base-content/80">{log.body}</p>
      {log.status === "failed" && log.errorMessage ? (
        <p className="mt-1 font-bold text-error">خطا: {log.errorMessage} {log.errorCode ? `(${log.errorCode})` : ""}</p>
      ) : null}
      {open ? (
        <div className="mt-2 space-y-1 border-t border-dashed border-base-300 pt-2 text-[11px] text-base-content/70">
          <div>وضعیت سرویس‌دهنده: {log.providerStatus ?? "—"} · HTTP: {log.httpStatus ?? "—"} · کد خطا: {log.errorCode ?? "—"}</div>
          <div>شناسه پیام: {log.providerMessageId ?? "—"}</div>
          {log.errorMessage ? <div>پیام خطا: {log.errorMessage}</div> : null}
          {log.response ? <pre dir="ltr" className="max-h-40 overflow-auto whitespace-pre-wrap rounded-lg bg-base-200 p-2 text-left text-[10px]">{log.response}</pre> : null}
        </div>
      ) : null}
    </div>
  );
}
