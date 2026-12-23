import { PageHeader } from "@/components/ui";
import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/db";
import { chatConversations, chatMessages, properties } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { Icon } from "@/components/Icon";
import { toFa } from "@/lib/format";
import { formatJalali } from "@/lib/jalali";
import { propertyHref } from "@/lib/property-url";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "چت‌های من", robots: { index: false } };

export default async function ChatsPage() {
  const user = (await getSessionUser())!;
  const rows = await db
    .select({
      c: chatConversations, propTitle: properties.title, propSlug: properties.slug, propCover: properties.coverImage,
      msgCount: sql<number>`(select count(*)::int from chat_messages where conversation_id = ${chatConversations.id})`,
    })
    .from(chatConversations)
    .leftJoin(properties, eq(chatConversations.propertyId, properties.id))
    .where(eq(chatConversations.guestPhone, user.phone))
    .orderBy(desc(chatConversations.lastMessageAt));

  void chatMessages;

  return (
    <div className="space-y-6">
      <PageHeader title="چت‌های من" icon="Messages2" subtitle={`${toFa(rows.length)} گفتگو`} />

      {rows.length === 0 ? (
        <div className="rounded-box border border-dashed border-base-300 bg-base-100 p-16 text-center">
          <Icon name="Messages2" size={56} color="#cbd5e1" />
          <div className="mt-4 font-medium text-base-content">هیچ گفتگویی ثبت نشده</div>
          <p className="mt-1 text-xs text-base-content/60">با کلیک روی «چت آنلاین» در هر آگهی، گفتگو را شروع کنید</p>
          <Link href="/properties" className="btn btn-primary mt-4">مشاهده آگهی‌ها</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map(({ c, propTitle, propSlug, propCover, msgCount }) => (
            <Link key={c.id} href={propSlug ? propertyHref(propSlug) : "#"} className="flex items-center gap-3 rounded-box shadow-md bg-base-100 p-3 transition hover:shadow-lg">
              <div className="h-16 w-20 shrink-0 overflow-hidden rounded-field bg-base-200">
                {propCover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={propCover} alt="" className="h-full w-full object-cover" />
                ) : null}
              </div>
              <div className="min-w-0 flex-1">
                <div className="line-clamp-1 text-sm font-medium text-base-content">{propTitle ?? "گفتگو"}</div>
                <div className="mt-1 flex items-center gap-2 text-xs text-base-content/60">
                  <span className="inline-flex items-center gap-1"><Icon name="Messages2" size={14} /> {toFa(msgCount)} پیام</span>
                  <span>•</span>
                  <span>{formatJalali(c.lastMessageAt)}</span>
                </div>
              </div>
              <Icon name="ArrowLeft2" size={18} color="#94a3b8" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
