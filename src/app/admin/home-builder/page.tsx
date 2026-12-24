import type { Metadata } from "next";
import { ensureHomeDoc } from "@/app/api/admin/page-builder/route";
import { parseDocument } from "@/lib/page-builder/types";
import PageBuilderClient from "./PageBuilderClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "صفحه‌ساز خانه", robots: { index: false } };

export default async function HomeBuilderPage() {
  const row = await ensureHomeDoc();
  return <PageBuilderClient initialDraft={parseDocument(row.draftDoc)} initialPublishedAt={row.publishedAt ? row.publishedAt.toISOString() : null} />;
}
