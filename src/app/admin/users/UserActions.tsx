"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/Icon";

export default function UserActions({ id, isVerified }: { id: number; isVerified: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const toggleVerification = async () => {
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/users/${id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isVerified: !isVerified }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) { alert(data.error ?? "ذخیره وضعیت تایید انجام نشد."); return; }
      router.refresh();
    } catch {
      alert("ارتباط با سرور برقرار نشد.");
    } finally { setBusy(false); }
  };

  const remove = async () => {
    if (!confirm("این کاربر حذف شود؟")) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/users/${id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok || !data.ok) { alert(data.error ?? "حذف کاربر انجام نشد."); return; }
      router.refresh();
    } catch {
      alert("ارتباط با سرور برقرار نشد.");
    } finally { setBusy(false); }
  };

  return (
    <div className="flex items-center gap-1.5">
      <button type="button" onClick={toggleVerification} disabled={busy} aria-label={isVerified ? "لغو تایید حساب" : "تایید حساب"} title={isVerified ? "لغو تایید" : "تایید حساب"} className={`btn btn-sm ${isVerified ? "btn-success btn-outline" : "btn-ghost border border-base-300 text-base-content/70 hover:border-success/40 hover:bg-success/5 hover:text-success"}`}>
        <Icon name="BadgeCheck" size={16} />{isVerified ? "تاییدشده" : "تایید"}
      </button>
      <button type="button" onClick={remove} disabled={busy} aria-label="حذف کاربر" title="حذف کاربر" className="btn btn-square btn-sm btn-ghost text-error hover:bg-error/10">
        <Icon name="Trash" size={16} />
      </button>
    </div>
  );
}
