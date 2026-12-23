"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toFa } from "@/lib/format";

export default function BookingSandboxPaymentPage() {
  const params = useSearchParams();
  const router = useRouter();
  const orderId = Number(params.get("orderId"));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const confirm = async () => {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/payment/booking/sandbox-confirm", {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include",
        body: JSON.stringify({ orderId }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error ?? "تأیید پرداخت آزمایشی ناموفق بود.");
      router.replace(`/payment/success?bookingId=${data.bookingId}&status=success`);
    } catch (e) { setError(e instanceof Error ? e.message : "خطا در پرداخت."); }
    finally { setBusy(false); }
  };

  return <main className="mx-auto max-w-lg px-4 py-16">
    <section className="rounded-box border border-warning/30 bg-warning/10 p-8 text-center">
      <p className="text-sm font-medium text-warning">درگاه آزمایشی</p>
      <h1 className="mt-2 text-2xl font-semibold text-base-content">تکمیل شبیه‌سازی پرداخت رزرو</h1>
      <p className="mt-3 text-sm leading-7 text-base-content/70">در این محیط تراکنش بانکی واقعی انجام نمی‌شود و مبلغی برداشت نخواهد شد. برای بررسی مسیر موفق پرداخت، دکمه زیر را بزنید.</p>
      <p className="mt-4 text-xs text-base-content/60">شماره پیگیری پرداخت: {toFa(orderId || "نامعتبر")}</p>
      {error && <p className="mt-4 rounded-box bg-error/10 p-3 text-sm text-error">{error}</p>}
      <button onClick={confirm} disabled={busy || !Number.isSafeInteger(orderId) || orderId < 1} className="mt-6 w-full rounded-box bg-success px-5 py-3 text-sm font-medium text-white disabled:opacity-50">{busy ? "در حال ثبت..." : "تأیید پرداخت آزمایشی"}</button>
    </section>
  </main>;
}
