import Link from "next/link";
import { redirect } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { agencies, ticketMessages, tickets } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { formatJalali } from "@/lib/jalali";
import { toFa } from "@/lib/format";
import TicketReply from "@/app/admin/tickets/TicketReply";

export const dynamic = "force-dynamic";

export default async function MyTicketsPage({ searchParams }: { searchParams: Promise<{ ticket?: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/dashboard/tickets");
  const list = await db.select({ ticket: tickets, agencyName: agencies.name })
    .from(tickets).leftJoin(agencies, eq(tickets.agencyId, agencies.id))
    .where(eq(tickets.userId, user.id)).orderBy(desc(tickets.createdAt)).limit(100);
  const selectedId = Number((await searchParams).ticket ?? 0);
  const selected = list.find(({ ticket }) => ticket.id === selectedId) ?? null;
  const allMessages = selected ? await db.select().from(ticketMessages).where(eq(ticketMessages.ticketId, selected.ticket.id)).orderBy(asc(ticketMessages.createdAt)) : [];
  // Internal staff notes are never visible to the ticket owner.
  const messages = allMessages.filter((m) => !m.isInternal);

  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-extrabold text-base-content">تیکت‌های من</h1><p className="mt-1 text-sm text-base-content/60">گفت‌وگو با پشتیبانی و آژانس‌ها را پیگیری کنید.</p></div>
      <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
        <aside className="max-h-[75vh] space-y-2 overflow-y-auto rounded-2xl border border-base-300 bg-base-100 p-3">
          {list.map(({ ticket, agencyName }) => <Link key={ticket.id} href={`/dashboard/tickets?ticket=${ticket.id}`} className={`block rounded-xl border p-3 ${selectedId === ticket.id ? "border-success/30 bg-success/10" : "border-base-300 hover:bg-base-200/60"}`}>
            <div className="flex justify-between gap-2"><b className="text-xs text-base-content">#{toFa(ticket.id)}</b><span className={`text-[10px] ${ticket.status === "open" ? "text-warning" : "text-base-content/60"}`}>{ticket.status === "open" ? "باز" : "بسته"}</span></div>
            <div className="mt-1 line-clamp-1 text-xs font-semibold text-base-content">{ticket.subject}</div>
            <div className="mt-1 text-[10px] text-base-content/50">{agencyName ? `آژانس ${agencyName}` : "پشتیبانی سایت"} · {formatJalali(ticket.createdAt)}</div>
          </Link>)}
          {list.length === 0 ? <div className="p-6 text-center text-xs text-base-content/60">تیکتی ثبت نکرده‌اید.</div> : null}
        </aside>
        <section className="min-h-80 rounded-2xl border border-base-300 bg-base-100 p-5">
          {!selected ? <div className="grid h-full min-h-64 place-items-center text-sm text-base-content/50">یک تیکت را برای مشاهده انتخاب کنید.</div> : <>
            <div className="border-b border-base-300 pb-4"><h2 className="font-bold text-base-content">{selected.ticket.subject}</h2><div className="mt-1 text-xs text-base-content/60">{selected.agencyName ? `آژانس ${selected.agencyName}` : "پشتیبانی سایت"} · #{toFa(selected.ticket.id)}</div></div>
            <div className="mt-4 space-y-3">
              {messages.map((message) => <div key={message.id} className={`flex ${message.sender === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-6 ${message.sender === "user" ? "bg-success text-white" : message.sender === "agency" ? "bg-info/10 text-info" : "bg-base-200 text-base-content"}`}>
                  <div className="text-[10px] font-bold opacity-70">{message.sender === "user" ? "شما" : message.sender === "agency" ? `آژانس ${selected.agencyName ?? ""}` : "پشتیبانی سایت"}</div>
                  <p className="mt-1 whitespace-pre-wrap">{message.body}</p>
                </div>
              </div>)}
            </div>
            <div className="mt-5 border-t border-base-300 pt-4"><TicketReply id={selected.ticket.id} status={selected.ticket.status} canClose={false} placeholder="پیام خود را بنویسید…" /></div>
            {selected.ticket.status === "closed" ? <p className="mt-2 text-xs text-base-content/60">این تیکت بسته شده است؛ پاسخ شما آن را دوباره باز می‌کند.</p> : null}
          </>}
        </section>
      </div>
    </div>
  );
}
