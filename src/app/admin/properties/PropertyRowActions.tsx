"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import RenewListingModal from "./RenewListingModal";

export default function PropertyRowActions({
  id, status, isFeatured, isVerified, title, expiresAt,
}: {
  id: number; status: string; isFeatured: boolean; isVerified: boolean; title: string; expiresAt: string | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [renewOpen, setRenewOpen] = useState(false);
  const renewable = status === "published" || status === "archived" || status === "expired";

  const act = async (patch: Record<string, unknown>) => {
    setBusy(true);
    try {
      await fetch(`/api/admin/properties/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const del = async () => {
    if (!confirm("این آگهی حذف شود؟")) return;
    setBusy(true);
    try {
      await fetch(`/api/admin/properties/${id}`, { method: "DELETE" });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap gap-1">
      <Link href={`/admin/properties/${id}/edit`} className="rounded-md border border-info/30 px-2 py-1 text-[10px] font-bold text-info hover:bg-info/10">ویرایش</Link>
      {status === "pending" ? (
        <button onClick={() => act({ status: "published" })} disabled={busy} className="rounded-md bg-success px-2 py-1 text-[10px] font-bold text-white hover:bg-success disabled:opacity-40">تایید</button>
      ) : null}
      {status === "published" ? (
        <button onClick={() => act({ status: "archived" })} disabled={busy} className="rounded-md bg-neutral px-2 py-1 text-[10px] font-bold text-white hover:bg-neutral disabled:opacity-40">آرشیو</button>
      ) : null}
      {status !== "published" && status !== "pending" ? (
        <button onClick={() => act({ status: "published" })} disabled={busy} className="rounded-md bg-success px-2 py-1 text-[10px] font-bold text-white hover:bg-success disabled:opacity-40">انتشار</button>
      ) : null}
      {status !== "rejected" ? (
        <button onClick={() => act({ status: "rejected" })} disabled={busy} className="rounded-md bg-error px-2 py-1 text-[10px] font-bold text-white hover:bg-error disabled:opacity-40">رد</button>
      ) : null}
      <button onClick={() => act({ isFeatured: !isFeatured })} disabled={busy} className={`btn btn-xs ${isFeatured ? "btn-warning" : "btn-ghost"}`}>
        <Icon name="Star1" size={13} variant={isFeatured ? "Bold" : "Linear"} /> ویژه
      </button>
      <button onClick={() => act({ isVerified: !isVerified })} disabled={busy} className={`btn btn-xs ${isVerified ? "btn-success" : "btn-ghost"}`}>
        {isVerified ? <Icon name="TickCircle" size={13} /> : null} تایید
      </button>
      {renewable ? (
        <button onClick={() => setRenewOpen(true)} disabled={busy} className="rounded-md bg-primary px-2 py-1 text-[10px] font-bold text-primary-content hover:bg-primary/90 disabled:opacity-40">تمدید</button>
      ) : null}
      <button onClick={del} disabled={busy} className="rounded-md border border-error/30 px-2 py-1 text-[10px] font-bold text-error hover:bg-error/10 disabled:opacity-40">حذف</button>
      {renewOpen ? (
        <RenewListingModal id={id} title={title} currentExpiresAt={expiresAt} status={status} onClose={() => setRenewOpen(false)} />
      ) : null}
    </div>
  );
}
