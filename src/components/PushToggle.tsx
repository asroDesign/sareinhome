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
      <div className="alert alert-warning rounded-box p-3 text-xs">
        <Icon name="Warning2" size={16} /> مرورگر شما از اعلان‌های وب پشتیبانی نمی‌کند
      </div>
    );
  }

  return (
    <div className={`rounded-box border p-4 ${enabled ? "border-primary/30 bg-primary/10" : "border-base-300 bg-base-100"}`}>
      <div className="flex items-center gap-3">
        <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-box ${enabled ? "bg-primary" : "bg-base-200"}`}>
          <Icon name={enabled ? "Notification" : "NotificationBing"} size={22} color={enabled ? "white" : "#64748b"} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium text-base-content">اعلان‌های فوری (Push Notifications)</div>
          <div className="mt-0.5 text-xs text-base-content/60">
            {enabled ? "شما اعلان‌های زنده رزرو، پیام و استعلام را دریافت می‌کنید" : "برای دریافت لحظه‌ای رزروها و استعلام‌ها فعال کنید"}
          </div>
        </div>
        <button
          onClick={enabled ? unsubscribe : subscribe}
          disabled={busy || !vapidEnabled}
          className={`btn btn-sm gap-1 ${enabled ? "btn-error" : "btn-primary"}`}
        >
          {busy ? <Spinner size={12} /> : null}
          {enabled ? "غیرفعال" : "فعال‌سازی"}
        </button>
      </div>
      {msg ? <div role="status" aria-live="polite" className={`alert mt-2 py-2 text-xs ${msg.tone === "success" ? "alert-success" : msg.tone === "warning" ? "alert-warning" : "alert-error"}`}><Icon name={msg.tone === "success" ? "TickCircle" : msg.tone === "warning" ? "Warning2" : "CloseCircle"} size={15} /> {msg.text}</div> : null}
      {!vapidEnabled ? (
        <div className="alert alert-warning mt-2 block py-2 text-2xs leading-6 [overflow-wrap:anywhere]">
          <Icon name="Lightbulb" size={15} className="ml-1 inline-block align-middle" /> برای فعال‌سازی، کلیدهای VAPID را در متغیرهای محیطی سرور تنظیم کنید:
          <code className="mr-1 rounded bg-base-100 px-1 font-mono">NEXT_PUBLIC_VAPID_PUBLIC_KEY</code> و
          <code className="mr-1 rounded bg-base-100 px-1 font-mono">VAPID_PRIVATE_KEY</code>
        </div>
      ) : null}
    </div>
  );
}
