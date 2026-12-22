import Link from "next/link";
import { db } from "@/db";
import { chatConversations, chatMessages, properties } from "@/db/schema";
import { asc, desc, eq, sql } from "drizzle-orm";
import { toFa } from "@/lib/format";
import { Icon } from "@/components/Icon";
import { Card, EmptyState, PageHeader } from "../_ui";

export const dynamic = "force-dynamic";

export default async function ChatsAdminPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const sp = await searchParams;
  const activeId = Number(sp.id ?? 0);

  const list = await db
    .select({
      c: chatConversations, propTitle: properties.title, propSlug: properties.slug,
      msgCount: sql<number>`(select count(*)::int from chat_messages where conversation_id = ${chatConversations.id})`,
    })
    .from(chatConversations)
    .leftJoin(properties, eq(chatConversations.propertyId, properties.id))
    .orderBy(desc(chatConversations.lastMessageAt))
    .limit(80);

  let messages: Array<typeof chatMessages.$inferSelect> = [];
  if (activeId) {
    messages = await db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.conversationId, activeId))
      .orderBy(asc(chatMessages.createdAt));
  }

  return (
    <div className="space-y-6">
      <PageHeader title="مدیریت چت‌ها" icon="Messages2" subtitle={`${toFa(list.length)} گفتگو`} />
      {list.length === 0 ? <EmptyState title="هنوز چتی ایجاد نشده" icon="Messages2" /> : (
        <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
          <Card className="max-h-[75vh] overflow-y-auto">
            <div className="space-y-2">
              {list.map(({ c, propTitle, msgCount }) => (
                <Link key={c.id} href={`/admin/chat?id=${c.id}`} className={`block rounded-xl border p-3 text-xs ${activeId === c.id ? "border-success/50 bg-success/10" : "border-base-300 hover:bg-base-200/60"}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-base-content">{c.guestName}</span>
                    <span className="text-[10px] text-base-content/60">{toFa(msgCount)} پیام</span>
                  </div>
                  <div className="mt-1 text-[10px] text-base-content/60 font-num">{c.guestPhone}</div>
                  {propTitle ? <div className="mt-1 flex items-center gap-1 line-clamp-1 text-[10px] text-base-content/60"><Icon name="House2" size={12} /> {propTitle}</div> : null}
                </Link>
              ))}
            </div>
          </Card>

          <Card className="max-h-[75vh] overflow-y-auto">
            {activeId === 0 ? (
              <div className="grid h-full place-items-center text-base-content/50">
                <div className="text-center">
                  <Icon name="Messages2" size={28} className="text-base-content/50" />
                  <div className="mt-2 text-sm">یک گفتگو را انتخاب کنید</div>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {messages.map((m) => (
                  <div key={m.id} className={`flex ${m.sender === "guest" ? "justify-start" : "justify-end"}`}>
                    <div className={`max-w-[75%] rounded-2xl px-4 py-2 text-xs leading-6 ${m.sender === "guest" ? "bg-success text-white" : "bg-base-200 text-base-content"}`}>
                      <div>{m.body}</div>
                      <div className="mt-1 flex items-center justify-between gap-2 text-[9px] opacity-70 font-num">
                        <span>{new Date(m.createdAt).toLocaleString("fa-IR")}</span>
                        {m.filtered ? <span className="rounded bg-error px-1 text-white">فیلتر شده</span> : null}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
