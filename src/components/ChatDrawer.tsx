"use client";

import { Icon } from "@/components/Icon";

import { useEffect, useRef, useState } from "react";
import { toFa } from "@/lib/format";
import { TextInput } from "@/components/forms";

type Message = { id: number; sender: "guest" | "owner"; body: string; createdAt: string };

export function ChatDrawer({ propertyId, propertyTitle }: { propertyId: number; propertyTitle: string }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [text, setText] = useState("");
  const [convId, setConvId] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);



  useEffect(() => {
    if (!open || !convId) return;
    const load = async () => {
      const r = await fetch(`/api/chat?conversationId=${convId}&guestPhone=${encodeURIComponent(phone)}`);
      const d = await r.json();
      if (d.ok) setMessages(d.messages);
    };
    load();
    const t = setInterval(load, 3000);
    return () => clearInterval(t);
  }, [open, convId, phone]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const canSend = name.trim().length > 1 && /^0?9\d{9}$/.test(phone.trim().replace(/\s/g, "")) && text.trim().length > 0;

  const send = async () => {
    if (!canSend || loading) return;
    setLoading(true);
    try {
      localStorage.setItem("chat_name", name);
      localStorage.setItem("chat_phone", phone);
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ propertyId, conversationId: convId, guestName: name, guestPhone: phone, body: text, sender: "guest" }),
      });
      const data = await res.json();
      if (data.ok) {
        setConvId(data.conversationId);
        setText("");
        // Optimistic add
        setMessages((m) => [
          ...m,
          { id: Date.now(), sender: "guest", body: text, createdAt: new Date().toISOString() },
        ]);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => {
          try { setName(localStorage.getItem("chat_name") ?? ""); setPhone(localStorage.getItem("chat_phone") ?? ""); } catch { /* Storage may be unavailable in private browsing. */ }
          setOpen(true);
        }}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-base-300 py-3 text-sm font-bold text-base-content hover:bg-base-200/60"
      >
        <Icon name="Messages2" size={18} /> گفتگو با ثبت‌کننده
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 grid place-items-end bg-black/50 md:place-items-center" onClick={() => setOpen(false)}>
          <div
            className="flex h-[85vh] w-full flex-col overflow-hidden rounded-t-3xl bg-base-100 shadow-2xl md:h-[80vh] md:max-w-lg md:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-base-300 bg-gradient-to-l from-success to-secondary p-4 text-white">
              <div>
                <div className="text-xs opacity-80">گفتگو درباره</div>
                <div className="line-clamp-1 text-sm font-bold">{propertyTitle}</div>
              </div>
              <button onClick={() => setOpen(false)} className="grid h-8 w-8 place-items-center rounded-full bg-white/20 hover:bg-white/30">
                ✕
              </button>
            </div>

            {!convId ? (
              <div className="border-b border-base-300 bg-success/10 p-4">
                <div className="mb-2 text-xs font-bold text-base-content">برای شروع گفتگو، اطلاعات خود را وارد کنید:</div>
                <div className="grid grid-cols-2 gap-2">
                  <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="نام شما"  />
                  <TextInput value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="شماره موبایل" className="font-num" />
                </div>
              </div>
            ) : null}

            <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-base-200/60 p-4">
              {messages.length === 0 ? (
                <div className="grid h-full place-items-center text-center text-xs text-base-content/50">
                  <div>
                    <div className="mb-2 text-4xl"><Icon name="Messages2" size={32} /></div>
                    <div>هنوز پیامی ارسال نشده است</div>
                    <div className="mt-1 text-[11px]">اولین پیام را ارسال کنید</div>
                  </div>
                </div>
              ) : null}
              {messages.map((m) => (
                <div key={m.id} className={`flex ${m.sender === "guest" ? "justify-start" : "justify-end"}`}>
                  <div
                    className={`max-w-[75%] rounded-2xl px-4 py-2 text-xs leading-6 ${
                      m.sender === "guest"
                        ? "bg-success text-white"
                        : "bg-base-100 border border-base-300 text-base-content"
                    }`}
                  >
                    {m.body}
                    <div className={`mt-1 text-[9px] ${m.sender === "guest" ? "text-white/70" : "text-base-content/50"} font-num`}>
                      {toFa(new Date(m.createdAt).toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" }))}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-base-300 bg-base-100 p-3">
              <div className="flex gap-2">
                <TextInput
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && send()}
                  placeholder="پیام خود را بنویسید..."
                  className="flex-1 outline-none"
                />
                <button
                  onClick={send}
                  disabled={!canSend || loading}
                  className="grid h-10 w-10 place-items-center rounded-full bg-success text-white transition disabled:opacity-40 hover:bg-success"
                >
                  ➤
                </button>
              </div>
              <div className="mt-2 text-center text-[10px] text-base-content/50">
                پیام‌ها به‌طور خودکار برای کلمات نامناسب فیلتر می‌شوند
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
