import Link from "next/link";
import { redirect } from "next/navigation";
import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { agencies, ticketMessages, tickets } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { formatJalali } from "@/lib/jalali";
import { toFa } from "@/lib/format";
import TicketReply from "@/app/admin/tickets/TicketReply";

export const dynamic = "force-dynamic";

export default async function AgencyTicketsPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/agency/tickets");
  if (user.role !== "agency") redirect("/agency");
  const [agency] = await db.select().from(agencies).where(eq(agencies.ownerId, user.id)).limit(1);
  if (!agency) return <div className="rounded-2xl bg-base-100 p-8 text-sm text-base-content/70">برای حساب شما آژانسی ثبت نشده است.</div>;
  const list = await db.select().from(tickets).where(eq(tickets.agencyId, agency.id)).orderBy(desc(tickets.createdAt)).limit(100);
  const activeId = Number((await searchParams).id ?? 0);
  const current = list.find((ticket) => ticket.id === activeId) ?? null;
  const allMessages = current ? await db.select().from(ticketMessages).where(and(eq(ticketMessages.ticketId, current.id))).orderBy(asc(ticketMessages.createdAt)) : [];
  // Internal notes: only the agency owner / assigned expert / author may see them.
  const messages = allMessages.filter((m) => !m.isInternal || m.authorId === user.id || current?.assignedTo === user.id);

  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-extrabold text-base-content">پیام‌های تیکت آژانس</h1><p className="mt-1 text-sm text-base-content/60">{toFa(list.length)} گفت‌وگوی ثبت‌شده با کاربران</p></div>
      <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
        <aside className="max-h-[75vh] space-y-2 overflow-y-auto rounded-2xl border border-base-300 bg-base-100 p-3">
          {list.map((ticket) => <Link key={ticket.id} href={`/agency/tickets?id=${ticket.id}`} className={`block rounded-xl border p-3 ${activeId === ticket.id ? "border-info/30 bg-info/10" : "border-base-300 hover:bg-base-200/60"}`}>
            <div className="flex justify-between gap-2"><b className="text-xs text-base-content">#{toFa(ticket.id)} · {ticket.userName}</b><span className={`text-[10px] ${ticket.status === "open" ? "text-warning" : "text-base-content/60"}`}>{ticket.status === "open" ? "باز" : "بسته"}</span></div>
            <div className="mt-1 line-clamp-1 text-xs font-semibold text-base-content">{ticket.subject}</div>
            <div className="mt-1 line-clamp-1 text-[10px] text-base-content/65">{ticket.userPhone} · {formatJalali(ticket.createdAt)}</div>
          </Link>)}
          {list.length === 0 ? <div className="p-6 text-center text-xs text-base-content/60">پیامی به آژانس نرسیده است.</div> : null}
        </aside>
        <section className="min-h-80 rounded-2xl border border-base-300 bg-base-100 p-5">
          {!current ? <div className="grid h-full min-h-64 place-items-center text-sm text-base-content/65">یک تیکت را برای مشاهده و پاسخ انتخاب کنید.</div> : <>
            <div className="border-b border-base-300 pb-4"><h2 className="font-bold text-base-content">{current.subject}</h2><div className="mt-1 text-xs text-base-content/60">{current.userName} · {current.userPhone} · #{toFa(current.id)}</div></div>
            <div className="mt-4 space-y-3">
              {messages.map((message) => <div key={message.id} className={`flex ${message.sender === "agency" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-6 ${message.sender === "agency" ? "bg-info text-white" : message.sender === "admin" ? "bg-success/10 text-success" : "bg-base-200 text-base-content"}`}>
                  <div className="text-[10px] font-bold opacity-70">{message.sender === "agency" ? "آژانس" : message.sender === "admin" ? "پشتیبانی سایت" : current.userName}</div>
                  <p className="mt-1 whitespace-pre-wrap">{message.body}</p>
                </div>
              </div>)}
            </div>
            <div className="mt-5 border-t border-base-300 pt-4"><TicketReply id={current.id} status={current.status} canClose={false} canInternal placeholder="پاسخ آژانس را بنویسید…" /></div>
            {current.status === "closed" ? <p className="mt-2 text-xs text-base-content/60">این تیکت بسته شده است؛ پاسخ شما آن را دوباره باز می‌کند.</p> : null}
          </>}
        </section>
      </div>
    </div>
  );
}
