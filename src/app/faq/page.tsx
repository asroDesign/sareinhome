import type { Metadata } from "next";
import { db } from "@/db";
import { faqs } from "@/db/schema";
import { SITE_URL } from "@/lib/constants";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "سوالات متداول",
  description: "پاسخ به پرسش‌های رایج کاربران درباره ثبت آگهی، پرداخت، پکیج‌ها و امنیت املاک‌یاب.",
  alternates: { canonical: `${SITE_URL}/faq` },
};

export default async function FaqPage() {
  const list = await db.select().from(faqs).orderBy(faqs.sortOrder);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: list.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <h1 className="text-2xl font-extrabold text-base-content">سوالات متداول</h1>
      <p className="mt-2 text-sm text-base-content/60">آنچه باید درباره سامانه املاک‌یاب بدانید.</p>

      <div className="mt-6 space-y-3">
        {list.map((f) => (
          <details key={f.id} className="group rounded-xl border border-base-300 bg-base-100 p-4 open:shadow-sm">
            <summary className="cursor-pointer list-none text-sm font-bold text-base-content">
              <div className="flex items-center justify-between">
                <span>{f.question}</span>
                <span className="grid h-6 w-6 place-items-center rounded-full bg-success/10 text-success transition group-open:rotate-45">+</span>
              </div>
            </summary>
            <p className="mt-3 text-sm leading-7 text-base-content/70">{f.answer}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
