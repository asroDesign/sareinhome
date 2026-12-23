"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import { Icon, type IconProps } from "@/components/Icon";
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
    <div className="flex items-center gap-0.5 whitespace-nowrap">
      <Link href={`/admin/properties/${id}/edit`} title="ویرایش" aria-label="ویرایش" className={iconButton}>
        <Icon name="Edit2" size={20} />
      </Link>
      {status !== "published" ? (
        <RowButton label={status === "pending" ? "تایید و انتشار" : "انتشار"} icon="TickCircle" tone="text-success" disabled={busy} onClick={() => act({ status: "published" })} />
      ) : (
        <RowButton label="آرشیو" icon="Folder2" disabled={busy} onClick={() => act({ status: "archived" })} />
      )}
      {status !== "rejected" ? (
        <RowButton label="رد آگهی" icon="CloseSquare" disabled={busy} onClick={() => act({ status: "rejected" })} />
      ) : null}
      <RowButton label={isFeatured ? "لغو ویژه" : "ویژه کردن"} icon="Star1" pressed={isFeatured} tone={isFeatured ? "text-warning" : undefined} disabled={busy} onClick={() => act({ isFeatured: !isFeatured })} />
      <RowButton label={isVerified ? "لغو نشان تایید" : "دادن نشان تایید"} icon="BadgeCheck" pressed={isVerified} tone={isVerified ? "text-success" : undefined} disabled={busy} onClick={() => act({ isVerified: !isVerified })} />
      {renewable ? <RowButton label="تمدید" icon="Calendar1" disabled={busy} onClick={() => setRenewOpen(true)} /> : null}
      <RowButton label="حذف" icon="Trash" tone="text-error" disabled={busy} onClick={del} />
      {renewOpen ? (
        <RenewListingModal id={id} title={title} currentExpiresAt={expiresAt} status={status} onClose={() => setRenewOpen(false)} />
      ) : null}
    </div>
  );
}

const iconButton = "btn btn-ghost btn-square btn-sm text-base-content/60 hover:text-primary";

function RowButton({ label, icon, tone, pressed, disabled, onClick }: {
  label: string; icon: IconProps["name"]; tone?: string; pressed?: boolean; disabled: boolean; onClick: () => void;
}) {
  return (
    <button type="button" title={label} aria-label={label} aria-pressed={pressed} disabled={disabled} onClick={onClick} className={tone ? `btn btn-ghost btn-square btn-sm ${tone}` : iconButton}>
      <Icon name={icon} size={20} />
    </button>
  );
}
