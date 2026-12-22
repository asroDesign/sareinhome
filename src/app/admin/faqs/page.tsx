import type { Metadata } from "next";
import { db } from "@/db";
import { faqs } from "@/db/schema";
import { asc } from "drizzle-orm";
import FaqsManager from "./FaqsManager";
import { Icon } from "@/components/Icon";
import { toFa } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "سوالات متداول", robots: { index: false } };

export default async function FaqsAdminPage() {
  const rows = await db.select().from(faqs).orderBy(asc(faqs.sortOrder), asc(faqs.id));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-base-content">
          <Icon name="MessageQuestion" size={26} color="#059669" variant="Bold" />
          سوالات متداول
        </h1>
        <p className="mt-1 text-sm text-base-content/60">{toFa(rows.length)} سوال — این FAQها در صفحه اصلی و /faq نمایش داده می‌شوند و در schema.org ثبت می‌شوند.</p>
      </div>
      <FaqsManager initial={rows} />
    </div>
  );
}
