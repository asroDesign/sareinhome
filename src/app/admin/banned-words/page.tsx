import { db } from "@/db";
import { bannedWords } from "@/db/schema";
import { asc } from "drizzle-orm";
import { toFa } from "@/lib/format";
import { Icon } from "@/components/Icon";
import { Card, PageHeader } from "../_ui";
import BannedWordsManager from "../BannedWordsManager";

export const dynamic = "force-dynamic";

export default async function BannedWordsAdminPage() {
  const rows = await db.select().from(bannedWords).orderBy(asc(bannedWords.id));

  return (
    <div className="space-y-6">
      <PageHeader title="فیلتر کلمات ممنوعه" icon="CloseCircle" subtitle={`${toFa(rows.length)} کلمه — فعال در چت، آگهی و نظرات`} />
      <Card>
        <div className="mb-4 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
          <Icon name="Lightbulb" size={17} className="mt-0.5 shrink-0 text-amber-600" /> کلمات ثبت شده در «چت» فقط در پیام‌های کاربران فیلتر می‌شوند، «آگهی» در متن آگهی‌ها و توضیحات، و «همه» در تمام بخش‌ها اعمال می‌شوند.
        </div>
        <BannedWordsManager initial={rows.map((w) => ({ id: w.id, word: w.word, scope: w.scope }))} />
      </Card>
    </div>
  );
}
