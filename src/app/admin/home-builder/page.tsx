import type { Metadata } from "next";
import { db } from "@/db";
import { homeBlocks } from "@/db/schema";
import { asc } from "drizzle-orm";
import HomeBuilderClient from "./HomeBuilderClient";
import { Icon } from "@/components/Icon";
import { toFa } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "صفحه‌ساز خانه", robots: { index: false } };

export default async function HomeBuilderPage() {
  const blocks = await db.select().from(homeBlocks).orderBy(asc(homeBlocks.sortOrder), asc(homeBlocks.id));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-base-content">
          <Icon name="Element3" size={26} color="#059669" variant="Bold" />
          صفحه‌ساز خانه
        </h1>
        <p className="mt-1 text-sm text-base-content/60">مدیریت بلاک‌های صفحه اصلی سایت — {toFa(blocks.length)} بلاک</p>
      </div>

      <div className="rounded-2xl border border-warning/30 bg-warning/10 p-4 text-xs text-warning">
        <Icon name="Lightbulb" size={16} className="mt-0.5 shrink-0 text-warning" /> هر بلاک را می‌توانید فعال/غیرفعال، جابجا، یا ویرایش کنید. نتیجه بلافاصله در صفحه اصلی نمایش داده می‌شود.
      </div>

      <HomeBuilderClient
        initialBlocks={blocks.map((b) => ({
          id: b.id, kind: b.kind, title: b.title ?? "", subtitle: b.subtitle ?? "",
          sortOrder: b.sortOrder, isActive: b.isActive,
          props: b.props as Record<string, unknown>,
        }))}
      />
    </div>
  );
}
