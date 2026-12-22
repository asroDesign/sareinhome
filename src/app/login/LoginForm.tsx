"use client";

import { useEffect, useRef, useState } from "react";
import { Spinner } from "@/components/Loading";
import { toFa } from "@/lib/format";
import { Icon } from "@/components/Icon";
import { TextInput } from "@/components/forms";

type Step = "phone" | "otp";

export default function LoginForm({ nextUrl }: { nextUrl?: string }) {
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);
  const [devCode, setDevCode] = useState<string | null>(null);
  const otpRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (countdown <= 0) return;
    const t = setInterval(() => setCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [countdown]);

  useEffect(() => {
    if (step === "otp") otpRef.current?.focus();
  }, [step]);

  // Auto-submit once the user has typed a full 6-digit code.
  // Using an effect avoids stale-closure bugs from setTimeout on the input handler.
  useEffect(() => {
    if (step === "otp" && code.length === 6 && !busy) {
      const t = setTimeout(() => { verifyOtp(); }, 120);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, step]);

  const requestOtp = async (silent?: boolean) => {
    setError(null);
    setBusy(true);
    try {
      const r = await fetch("/api/auth/request-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ phone }),
      });
      const d = await r.json();
      if (!d.ok) { setError(d.error ?? "خطا"); return; }
      setStep("otp");
      setCountdown(60);
      setDevCode(d.devCode ?? null);
      if (silent) setNotice("کد جدید ارسال شد.");
      else setNotice(null);
    } catch {
      setError("خطا در ارسال کد. اتصال اینترنت خود را بررسی کنید.");
    } finally { setBusy(false); }
  };

  const verifyOtp = async () => {
    setError(null);
    setBusy(true);
    try {
      const r = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ phone, code }),
      });
      const d = await r.json();
      if (!d.ok) {
        setError(d.error ?? "خطا");
        setBusy(false);
        return;
      }

      // ─── Verify the cookie is actually attached before redirecting ─
      // This handles a subtle race where the browser hasn't finished
      // storing the Set-Cookie before we navigate. We poll `/api/auth/me`
      // until it returns our user (or timeout after 2s).
      let confirmed = false;
      for (let i = 0; i < 10; i++) {
        const meRes = await fetch("/api/auth/me", { credentials: "include", cache: "no-store" });
        const me = await meRes.json();
        if (me.ok && me.user?.id === d.user?.id) { confirmed = true; break; }
        await new Promise((r) => setTimeout(r, 200));
      }
      if (!confirmed) {
        setError("مشکل در تنظیم نشست. لطفاً کوکی‌های مرورگر را بررسی و مجدداً تلاش کنید.");
        setBusy(false);
        return;
      }

      // Full page load ensures RSC sees the cookie
      const role = d.user?.role ?? "user";
      const dest = nextUrl || landingForRole(role);
      window.location.assign(dest);
      // Keep spinner while navigating
    } catch {
      setError("خطا در برقراری ارتباط");
      setBusy(false);
    }
  };

  return (
    <div className="mt-6 space-y-4">
      {step === "phone" ? (
        <>
          <label className="block">
            <span className="mb-2 block text-xs font-bold text-base-content/80">شماره موبایل</span>
            <div className="input input-bordered flex h-auto w-full items-center gap-2 bg-base-100 px-3 py-2 focus-within:outline-primary">
              <span className="text-sm text-base-content/60">+۹۸</span>
              <TextInput
                inputMode="tel"
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && phone && requestOtp()}
                placeholder="09xxxxxxxxx"
                className="w-full border-0 bg-transparent text-lg font-num outline-none"
              />
            </div>
            <p className="mt-2 text-[11px] text-base-content/65">با ادامه، شرایط و قوانین را می‌پذیرم.</p>
          </label>
          {error ? <Alert kind="error">{error}</Alert> : null}
          <button
            onClick={() => requestOtp()}
            disabled={busy || phone.length < 10}
            className="btn btn-primary w-full gap-2 text-sm"
          >
            {busy ? <Spinner size={18} /> : null}
            {busy ? "در حال ارسال..." : "ارسال کد تایید"}
          </button>
        </>
      ) : (
        <>
          <div className="alert alert-success flex-col gap-1 rounded-xl p-3 text-center">
            <div className="text-xs">
              کد ۶ رقمی به شماره <span className="font-mono font-bold font-num">{phone}</span> ارسال شد
            </div>
            {devCode ? (
              <div className="mt-2 rounded-lg bg-warning/15 p-2 text-[11px] text-warning-content">
                <Icon name="InfoCircle" size={14} className="ml-1 inline-block align-middle" />
                کد آزمایشی (محیط توسعه): <span className="font-mono font-bold font-num">{devCode}</span>
              </div>
            ) : null}
          </div>

          <label className="block">
            <span className="mb-2 block text-xs font-bold text-base-content/80">کد یکبار مصرف (OTP)</span>
            <input
              ref={otpRef}
              inputMode="numeric"
              dir="ltr"
              maxLength={6}
              value={code}
              onChange={(e) => {
                const v = e.target.value.replace(/\D/g, "").slice(0, 6);
                setCode(v);
              }}
              className="input input-bordered h-auto w-full px-4 py-3 text-center text-2xl font-bold tracking-[0.5em] font-num focus:outline-primary"
              placeholder="------"
            />
          </label>

          {error ? <Alert kind="error">{error}</Alert> : null}
          {notice ? <Alert kind="success">{notice}</Alert> : null}

          <button
            onClick={verifyOtp}
            disabled={busy || code.length !== 6}
            className="btn btn-primary w-full gap-2 text-sm"
          >
            {busy ? <Spinner size={18} /> : null}
            {busy ? "در حال تایید..." : <><Icon name="TickCircle" size={17} /> ورود به حساب</>}
          </button>

          <div className="flex items-center justify-between text-xs">
            <button onClick={() => { setStep("phone"); setCode(""); setError(null); setNotice(null); }} className="text-base-content/65 hover:text-primary">
              <Icon name="ArrowLeft2" size={14} className="ml-1 inline-block align-middle" /> تغییر شماره
            </button>
            {countdown > 0 ? (
              <span className="text-base-content/65 font-num">ارسال مجدد در {toFa(countdown)} ثانیه</span>
            ) : (
              <button onClick={() => requestOtp(true)} disabled={busy} className="font-bold text-primary hover:underline">
                ارسال مجدد کد
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function Alert({ kind, children }: { kind: "error" | "success"; children: React.ReactNode }) {
  const cls = kind === "error" ? "alert-error" : "alert-success";
  const icon = kind === "error" ? "Warning2" : "TickCircle";
  return <div role={kind === "error" ? "alert" : "status"} className={`alert ${cls} rounded-lg p-3 text-xs`}><Icon name={icon} size={16} />{children}</div>;
}

function landingForRole(role: string): string {
  switch (role) {
    case "admin": return "/admin";
    case "agency": return "/agency";
    case "host": return "/host";
    default: return "/dashboard";
  }
}
