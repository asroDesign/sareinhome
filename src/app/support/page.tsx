import type { Metadata } from "next";
import { db } from "@/db";
import { tickets } from "@/db/schema";
import { desc } from "drizzle-orm";
import { SITE_URL } from "@/lib/constants";
import { toFa } from "@/lib/format";
import SupportForm from "./SupportForm";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "پشتیبانی و تیکت",
  description: "ثبت تیکت پشتیبانی برای مشکلات فنی، مالی و درخواست‌ها. پاسخگویی سریع کارشناسان املاک‌یاب.",
  alternates: { canonical: `${SITE_URL}/support` },
};

export default async function Page() {
  const list = await db.select().from(tickets).orderBy(desc(tickets.createdAt)).limit(10);
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-6 text-center">
        <div className="text-primary"><Icon name="Ticket" size={36} /></div>
        <h1 className="mt-2 text-2xl font-extrabold text-base-content">پشتیبانی املاک‌یاب</h1>
        <p className="mt-2 text-sm text-base-content/60">با ثبت تیکت، مشکل خود را با کارشناسان ما در میان بگذارید.</p>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <SupportForm />
        <div className="rounded-2xl border border-base-300 bg-base-100 p-6">
          <h2 className="mb-3 font-bold text-base-content">آخرین تیکت‌ها</h2>
          <div className="space-y-2">
            {list.map((t) => (
              <div key={t.id} className="rounded-xl border border-base-300 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-base-content">#{toFa(t.id)} — {t.subject}</span>
                  <span className={`rounded-md px-2 py-0.5 text-[10px] ${t.status === "open" ? "bg-warning/10 text-warning" : "bg-success/10 text-success"}`}>
                    {t.status === "open" ? "در انتظار" : "بسته"}
                  </span>
                </div>
                <div className="mt-1 line-clamp-1 text-[11px] text-base-content/60">{t.body}</div>
              </div>
            ))}
            {list.length === 0 ? <div className="text-sm text-base-content/60">تیکتی ثبت نشده.</div> : null}
          </div>
        </div>
      </div>
    </div>
  );
}
