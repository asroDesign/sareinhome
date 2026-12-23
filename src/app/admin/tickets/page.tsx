import Link from "next/link";
import { db } from "@/db";
import { ticketMessages, tickets, users } from "@/db/schema";
import { asc, desc, eq, inArray } from "drizzle-orm";
import { toFa } from "@/lib/format";
import { Icon } from "@/components/Icon";
import { Badge, Card, EmptyState, PageHeader } from "../_ui";
import TicketReply from "./TicketReply";
import CreateTicketForUser from "./CreateTicketForUser";
import TicketManage from "./TicketManage";

export const dynamic = "force-dynamic";

export default async function TicketsAdminPage({ searchParams }: { searchParams: Promise<{ id?: string; dept?: string; status?: string }> }) {
  const sp = await searchParams;
  const activeId = Number(sp.id ?? 0);
  const dept = sp.dept ?? "";
  const statusFilter = sp.status ?? "";

  let list = await db.select().from(tickets).orderBy(desc(tickets.createdAt)).limit(80);
  if (dept) list = list.filter((t) => t.department === dept);
  if (statusFilter) list = list.filter((t) => t.status === statusFilter);

  const staff = await db.select({ id: users.id, name: users.name, phone: users.phone, role: users.role })
    .from(users)
    .where(inArray(users.role, ["admin", "host", "agency"]))
    .orderBy(users.name)
    .limit(200);

  let messages: Array<typeof ticketMessages.$inferSelect> = [];
  let current: typeof tickets.$inferSelect | null = null;
  let assigneeName = "";
  if (activeId) {
    [current] = await db.select().from(tickets).where(eq(tickets.id, activeId)).limit(1);
    messages = await db.select().from(ticketMessages).where(eq(ticketMessages.ticketId, activeId)).orderBy(asc(ticketMessages.createdAt));
    if (current?.assignedTo) {
      const [a] = await db.select({ name: users.name }).from(users).where(eq(users.id, current.assignedTo)).limit(1);
      assigneeName = a?.name ?? "";
    }
  }

  const filters = [
    { key: "", label: "همه" },
    { key: "support", label: "پشتیبانی" },
    { key: "sales", label: "فروش" },
    { key: "daily", label: "روزانه" },
    { key: "finance", label: "مالی" },
    { key: "technical", label: "فناوری" },
    { key: "agency", label: "آژانس‌ها" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="تیکت‌های پشتیبانی" icon="Ticket" subtitle={`${toFa(list.length)} تیکت`} />
      <CreateTicketForUser staff={staff} />

      <div className="flex flex-wrap gap-2">
        {filters.map((f) => (
          <Link key={f.key} href={`/admin/tickets?dept=${f.key}${statusFilter ? `&status=${statusFilter}` : ""}`}
            className={`rounded-full px-3 py-1.5 text-xs font-medium ${dept === f.key ? "bg-primary text-white" : "bg-base-100 text-base-content/80 shadow-xs hover:text-primary"}`}>
            {f.label}
          </Link>
        ))}
        <Link href={`/admin/tickets?dept=${dept}&status=${statusFilter === "open" ? "" : "open"}`}
          className={`rounded-full px-3 py-1.5 text-xs font-medium ${statusFilter === "open" ? "bg-primary text-white" : "bg-base-100 text-base-content/80 shadow-xs hover:text-primary"}`}>
          باز
        </Link>
        <Link href={`/admin/tickets?dept=${dept}&status=${statusFilter === "closed" ? "" : "closed"}`}
          className={`rounded-full px-3 py-1.5 text-xs font-medium ${statusFilter === "closed" ? "bg-primary text-white" : "bg-base-100 text-base-content/80 shadow-xs hover:text-primary"}`}>
          بسته
        </Link>
      </div>

      {list.length === 0 ? <EmptyState title="تیکتی نیست" icon="Ticket" /> : (
        <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
          <Card className="max-h-[75vh] overflow-y-auto">
            <div className="space-y-2">
              {list.map((t) => (
                <Link key={t.id} href={`/admin/tickets?id=${t.id}&dept=${dept}&status=${statusFilter}`} className={`block rounded-box border p-3 text-xs ${activeId === t.id ? "border-primary/50 bg-primary/10" : "border-base-300 hover:bg-base-200/60"}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-base-content">#{toFa(t.id)}</span>
                    {t.status === "open" ? <Badge color="amber">در انتظار</Badge> : <Badge color="green">بسته</Badge>}
                  </div>
                  <div className="mt-1 line-clamp-1 font-medium text-base-content">{t.subject}</div>
                  <div className="mt-1 text-2xs text-base-content/60">{t.userName} • {t.userPhone} • {t.department}</div>
                  {t.assignedTo ? <div className="mt-0.5 text-2xs text-info">ارجاع‌شده به کارشناس</div> : null}
                </Link>
              ))}
            </div>
          </Card>

          <Card className="max-h-[75vh] overflow-y-auto">
            {!current ? (
              <div className="grid h-full place-items-center text-base-content/65">
                <div className="text-center">
                  <Icon name="Ticket" size={26} className="text-base-content/65" />
                  <div className="mt-2 text-sm">یک تیکت را انتخاب کنید</div>
                </div>
              </div>
            ) : (
              <>
                <div className="mb-3 border-b border-base-300 pb-3">
                  <div className="text-lg font-medium text-base-content">{current.subject}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-base-content/60">
                    <span>#{toFa(current.id)}</span>
                    <Badge color="slate">{current.category}</Badge>
                    <Badge color="indigo">اولویت {current.priority}</Badge>
                    <Badge color="indigo">دپارتمان {current.department}</Badge>
                    {current.assignedTo ? <Badge color="green">کارشناس: {assigneeName || `#${toFa(current.assignedTo)}`}</Badge> : <Badge color="slate">بدون کارشناس</Badge>}
                  </div>
                  <TicketManage id={current.id} priority={current.priority} department={current.department} assignedTo={current.assignedTo} staff={staff} />
                </div>
                <div className="space-y-3">
                  {messages.map((m) => (
                    <div key={m.id} className={`flex ${m.sender === "user" ? "justify-start" : "justify-end"}`}>
                      <div className={`max-w-[80%] rounded-box px-4 py-2 text-xs leading-6 ${m.isInternal ? "border border-warning/50 bg-warning/10 text-base-content" : m.sender === "user" ? "bg-base-200 text-base-content" : "bg-primary text-white"}`}>
                        <div className="text-2xs font-medium opacity-70">
                          {m.isInternal ? "یادداشت داخلی" : m.sender === "user" ? current.userName : m.sender === "agency" ? "مدیر آژانس" : "مدیر پشتیبانی"}
                        </div>
                        <div className="mt-1">{m.body}</div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 border-t border-base-300 pt-3">
                  <TicketReply id={current.id} status={current.status} canInternal />
                </div>
              </>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
