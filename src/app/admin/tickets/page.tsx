import Link from "next/link";
import { db } from "@/db";
import { ticketMessages, tickets } from "@/db/schema";
import { asc, desc, eq } from "drizzle-orm";
import { toFa } from "@/lib/format";
import { Icon } from "@/components/Icon";
import { Badge, Card, EmptyState, PageHeader } from "../_ui";
import TicketReply from "./TicketReply";

export const dynamic = "force-dynamic";

export default async function TicketsAdminPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const sp = await searchParams;
  const activeId = Number(sp.id ?? 0);

  const list = await db.select().from(tickets).orderBy(desc(tickets.createdAt)).limit(80);

  let messages: Array<typeof ticketMessages.$inferSelect> = [];
  let current: typeof tickets.$inferSelect | null = null;
  if (activeId) {
    [current] = await db.select().from(tickets).where(eq(tickets.id, activeId)).limit(1);
    messages = await db.select().from(ticketMessages).where(eq(ticketMessages.ticketId, activeId)).orderBy(asc(ticketMessages.createdAt));
  }

  return (
    <div className="space-y-6">
      <PageHeader title="تیکت‌های پشتیبانی" icon="Ticket" subtitle={`${toFa(list.length)} تیکت`} />
      {list.length === 0 ? <EmptyState title="تیکتی نیست" icon="Ticket" /> : (
        <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
          <Card className="max-h-[75vh] overflow-y-auto">
            <div className="space-y-2">
              {list.map((t) => (
                <Link key={t.id} href={`/admin/tickets?id=${t.id}`} className={`block rounded-xl border p-3 text-xs ${activeId === t.id ? "border-success/50 bg-success/10" : "border-base-300 hover:bg-base-200/60"}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-base-content">#{toFa(t.id)}</span>
                    {t.status === "open" ? <Badge color="amber">در انتظار</Badge> : <Badge color="green">بسته</Badge>}
                  </div>
                  <div className="mt-1 line-clamp-1 font-bold text-base-content">{t.subject}</div>
                  <div className="mt-1 text-[10px] text-base-content/60">{t.userName} • {t.userPhone}</div>
                </Link>
              ))}
            </div>
          </Card>

          <Card className="max-h-[75vh] overflow-y-auto">
            {!current ? (
              <div className="grid h-full place-items-center text-base-content/50">
                <div className="text-center">
                  <Icon name="Ticket" size={26} className="text-base-content/50" />
                  <div className="mt-2 text-sm">یک تیکت را انتخاب کنید</div>
                </div>
              </div>
            ) : (
              <>
                <div className="mb-3 border-b border-base-300 pb-3">
                  <div className="text-lg font-bold text-base-content">{current.subject}</div>
                  <div className="mt-1 flex items-center gap-2 text-[11px] text-base-content/60">
                    <span>#{toFa(current.id)}</span>
                    <Badge color="slate">{current.category}</Badge>
                    <Badge color="indigo">اولویت {current.priority}</Badge>
                  </div>
                </div>
                <div className="space-y-3">
                  {messages.map((m) => (
                    <div key={m.id} className={`flex ${m.sender === "user" ? "justify-start" : "justify-end"}`}>
                      <div className={`max-w-[80%] rounded-2xl px-4 py-2 text-xs leading-6 ${m.sender === "user" ? "bg-base-200 text-base-content" : "bg-success text-white"}`}>
                        <div className="text-[9px] font-bold opacity-70">{m.sender === "user" ? current.userName : m.sender === "agency" ? "مدیر آژانس" : "مدیر پشتیبانی"}</div>
                        <div className="mt-1">{m.body}</div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 border-t border-base-300 pt-3">
                  <TicketReply id={current.id} status={current.status} />
                </div>
              </>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
