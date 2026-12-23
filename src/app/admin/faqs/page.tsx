import { PageHeader } from "@/components/ui";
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
      <PageHeader title="سوالات متداول" icon="MessageQuestion" subtitle={`${toFa(rows.length)} سوال — این FAQها در صفحه اصلی و /faq نمایش داده می‌شوند و در schema.org ثبت می‌شوند.`} />
      <FaqsManager initial={rows} />
    </div>
  );
}
