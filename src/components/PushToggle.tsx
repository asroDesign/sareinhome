"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { Spinner } from "@/components/Loading";

function urlBase64ToUint8Array(base64: string): Uint8Array {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const b64 = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(b64);
  const arr = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
  return arr;
}

export function PushToggle() {
  const [supported, setSupported] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [vapidKey, setVapidKey] = useState<string | null>(null);
  const [vapidEnabled, setVapidEnabled] = useState(false);
  const [msg, setMsg] = useState<{ text: string; tone: "success" | "warning" | "error" } | null>(null);

  useEffect(() => {
    (async () => {
      if (typeof window === "undefined") return;
      const supp = "serviceWorker" in navigator && "PushManager" in window;
      setSupported(supp);
      if (!supp) return;
      const reg = await navigator.serviceWorker.ready.catch(() => null);
      if (!reg) return;
      const sub = await reg.pushManager.getSubscription();
      setEnabled(!!sub);
      try {
        const r = await fetch("/api/push/vapid");
        const d = await r.json();
        setVapidKey(d.key || null);
        setVapidEnabled(!!d.enabled);
      } catch {}
    })();
  }, []);

  const subscribe = async () => {
    if (!vapidKey) { setMsg({ text: "کلید VAPID تنظیم نشده — از پنل ادمین تنظیم کنید", tone: "warning" }); return; }
    setBusy(true); setMsg(null);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") { setMsg({ text: "دسترسی اعلان‌ها رد شد", tone: "error" }); return; }
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        // Cast to satisfy stricter TS lib types for PushSubscription
        applicationServerKey: urlBase64ToUint8Array(vapidKey) as unknown as BufferSource,
      });
      const json = sub.toJSON();
      const r = await fetch("/api/push/subscribe", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: json.endpoint, keys: json.keys,
          userAgent: navigator.userAgent,
        }),
      });
      if (r.ok) { setEnabled(true); setMsg({ text: "اعلان‌ها فعال شد", tone: "success" }); }
      else setMsg({ text: "خطا در ثبت subscription", tone: "error" });
    } catch (e) {
      setMsg({ text: e instanceof Error ? e.message : "خطا", tone: "error" });
    } finally { setBusy(false); }
  };

  const unsubscribe = async () => {
    setBusy(true); setMsg(null);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await fetch(`/api/push/subscribe?endpoint=${encodeURIComponent(sub.endpoint)}`, { method: "DELETE" });
        await sub.unsubscribe();
      }
      setEnabled(false);
      setMsg({ text: "اعلان‌ها غیرفعال شد", tone: "success" });
    } finally { setBusy(false); }
  };

  if (!supported) {
    return (
      <div className="alert alert-warning rounded-xl p-3 text-xs">
        <Icon name="Warning2" size={16} /> مرورگر شما از اعلان‌های وب پشتیبانی نمی‌کند
      </div>
    );
  }

  return (
    <div className={`rounded-2xl border p-4 ${enabled ? "border-emerald-200 bg-emerald-50" : "border-slate-200 bg-white"}`}>
      <div className="flex items-center gap-3">
        <div className={`grid h-11 w-11 place-items-center rounded-xl ${enabled ? "bg-emerald-500" : "bg-slate-100"}`}>
          <Icon name={enabled ? "Notification" : "NotificationBing"} size={22} color={enabled ? "white" : "#64748b"} variant="Bold" />
        </div>
        <div className="flex-1">
          <div className="text-sm font-bold text-slate-900">اعلان‌های فوری (Push Notifications)</div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            {enabled ? "شما اعلان‌های زنده رزرو، پیام و استعلام را دریافت می‌کنید" : "برای دریافت لحظه‌ای رزروها و استعلام‌ها فعال کنید"}
          </div>
        </div>
        <button
          onClick={enabled ? unsubscribe : subscribe}
          disabled={busy || !vapidEnabled}
          className={`flex items-center gap-1 rounded-lg px-4 py-2 text-xs font-bold text-white disabled:opacity-40 ${enabled ? "bg-rose-500 hover:bg-rose-600" : "bg-emerald-600 hover:bg-emerald-700"}`}
        >
          {busy ? <Spinner size={12} /> : null}
          {enabled ? "غیرفعال" : "فعال‌سازی"}
        </button>
      </div>
      {msg ? <div role="status" aria-live="polite" className={`alert mt-2 py-2 text-[11px] ${msg.tone === "success" ? "alert-success" : msg.tone === "warning" ? "alert-warning" : "alert-error"}`}><Icon name={msg.tone === "success" ? "TickCircle" : msg.tone === "warning" ? "Warning2" : "CloseCircle"} size={15} /> {msg.text}</div> : null}
      {!vapidEnabled ? (
        <div className="alert alert-warning mt-2 py-2 text-[10px]">
          <Icon name="Lightbulb" size={15} /> برای فعال‌سازی، کلیدهای VAPID را در متغیرهای محیطی سرور تنظیم کنید:
          <code className="mr-1 rounded bg-white px-1 font-mono">NEXT_PUBLIC_VAPID_PUBLIC_KEY</code> و
          <code className="mr-1 rounded bg-white px-1 font-mono">VAPID_PRIVATE_KEY</code>
        </div>
      ) : null}
    </div>
  );
}
