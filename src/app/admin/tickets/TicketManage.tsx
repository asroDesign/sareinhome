"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { SelectInput } from "@/components/forms";
import { TICKET_DEPARTMENTS } from "@/lib/tickets";

type StaffRow = { id: number; name: string; phone: string; role: string };

export default function TicketManage({
  id, priority, department, assignedTo, staff,
}: {
  id: number;
  priority: string;
  department: string;
  assignedTo: number | null;
  staff: StaffRow[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const patch = async (payload: Record<string, unknown>) => {
    setBusy(true);
    setError("");
    const res = await fetch(`/api/admin/tickets/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    setBusy(false);
    if (!data?.ok) { setError(data?.error ?? "خطا در به‌روزرسانی"); return; }
    router.refresh();
  };

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <SelectInput
        value={assignedTo ?? ""}
        onChange={(e) => void patch({ assignedTo: e.target.value ? Number(e.target.value) : null })}
        disabled={busy}
        aria-label="ارجاع به کارشناس"
        className="select-sm w-48"
      >
        <option value="">بدون ارجاع</option>
        {staff.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.role})</option>)}
      </SelectInput>
      <SelectInput
        value={department}
        onChange={(e) => void patch({ department: e.target.value })}
        disabled={busy}
        aria-label="دپارتمان"
        className="select-sm w-40"
      >
        {TICKET_DEPARTMENTS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
      </SelectInput>
      <SelectInput
        value={priority}
        onChange={(e) => void patch({ priority: e.target.value })}
        disabled={busy}
        aria-label="اولویت"
        className="select-sm w-32"
      >
        <option value="low">کم</option>
        <option value="normal">عادی</option>
        <option value="high">بالا</option>
        <option value="urgent">فوری</option>
      </SelectInput>
      {error ? <span className="text-xs font-bold text-error">{error}</span> : null}
    </div>
  );
}
