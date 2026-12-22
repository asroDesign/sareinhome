import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/db";
import { packages } from "@/db/schema";
import { eq } from "drizzle-orm";
import { formatPrice, toFa } from "@/lib/format";
import { SITE_URL } from "@/lib/constants";
import { PurchaseButton } from "./PurchaseButton";
import { Icon, type IconProps } from "@/components/Icon";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "پکیج‌های ثبت آگهی املاک",
  description: "پکیج‌های اقتصادی، طلایی و آژانس برای ثبت آگهی املاک با امکانات نردبان، فوری، ویژه، تور مجازی و اولویت نمایش.",
  alternates: { canonical: `${SITE_URL}/packages` },
};

export default async function PackagesPage() {
  const list = await db.select().from(packages).where(eq(packages.isActive, true));

  const featureRows: Array<{ key: keyof typeof packages.$inferSelect; label: string; icon: IconProps["name"]; kind?: "count" | "bool" }> = [
    { key: "maxListings", label: "تعداد آگهی فعال", icon: "House2", kind: "count" },
    { key: "maxImages", label: "تعداد تصویر برای هر آگهی", icon: "Image", kind: "count" },
    { key: "maxVideos", label: "تعداد ویدیو", icon: "Play", kind: "count" },
    { key: "durationDays", label: "مدت اعتبار (روز)", icon: "Calendar1", kind: "count" },
    { key: "priorityBoost", label: "اولویت نمایش (+)", icon: "Sparkles", kind: "count" },
    { key: "allowFeatured", label: "نمایش ویژه", icon: "Star1", kind: "bool" },
    { key: "allowUrgent", label: "نمایش فوری", icon: "NotificationBing", kind: "bool" },
    { key: "allowLadder", label: "نردبان و ارتقا", icon: "ArrowUp2", kind: "bool" },
    { key: "allowColored", label: "آگهی رنگی", icon: "Palette", kind: "bool" },
    { key: "allowHomeFeature", label: "نمایش در صفحه اول", icon: "Home2", kind: "bool" },
    { key: "allowSlider", label: "نمایش در اسلایدر", icon: "PanelsTopLeft", kind: "bool" },
    { key: "allowVirtualTour", label: "تور مجازی ۳۶۰°", icon: "Eye", kind: "bool" },
    { key: "allow3dFile", label: "فایل ۳ بعدی", icon: "Box1", kind: "bool" },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      {/* Hero */}
      <div className="text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-success/30 bg-success/10 px-3 py-1 text-[11px] font-bold text-success">
          <Icon name="Gift" size={14} /> پکیج‌های شفاف و اقتصادی
        </div>
        <h1 className="mt-4 text-3xl font-extrabold text-base-content md:text-4xl">پکیج خود را انتخاب کنید</h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-8 text-base-content/60">
          سه پکیج اقتصادی، طلایی و آژانس با امکانات متنوع — همه با ضمانت بازگشت وجه ۷ روزه و پرداخت امن زرین‌پال.
        </p>
      </div>

      {/* Package cards */}
      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {list.map((p, idx) => {
          const isGold = p.slug === "gold";
          const finalPrice = Math.round(p.price * (1 - p.discountPercent / 100));
          return (
            <div
              key={p.id}
              className={`card-hover relative flex flex-col overflow-hidden rounded-3xl transition ${
                isGold
                  ? "border-2 border-success/50 bg-base-100 shadow-2xl ring-8 ring-success/40"
                  : "border border-base-300 bg-base-100 shadow-sm"
              }`}
            >
              {isGold ? (
                <div className="absolute -top-0 right-0 left-0 bg-gradient-to-l from-success to-secondary py-1.5 text-center text-[11px] font-extrabold text-white">
                  <span className="inline-flex items-center justify-center gap-1"><Icon name="Star1" size={13} /> پیشنهاد ویژه املاک‌یاب</span>
                </div>
              ) : null}

              <div className={`p-6 ${isGold ? "pt-10" : ""}`}>
                <div className="mb-1 text-primary"><Icon name={idx === 0 ? "Gift" : idx === 1 ? "Star1" : "Crown1"} size={34} /></div>
                <div className="text-xl font-extrabold text-base-content">{p.name}</div>
                <p className="mt-1 text-xs leading-6 text-base-content/60">{p.description}</p>

                <div className="my-6 text-center">
                  {p.discountPercent > 0 ? (
                    <div className="mb-1 flex items-center justify-center gap-2">
                      <span className="text-xs text-base-content/65 line-through font-num">{formatPrice(p.price)}</span>
                      <span className="rounded-full bg-error px-2 py-0.5 text-[10px] font-bold text-white">{toFa(p.discountPercent)}٪ تخفیف</span>
                    </div>
                  ) : null}
                  <div className={`text-3xl font-extrabold font-num ${isGold ? "text-success" : "text-base-content"}`}>
                    {p.price === 0 ? "رایگان" : formatPrice(finalPrice)}
                  </div>
                  <div className="mt-1 text-[11px] text-base-content/60">
                    {p.price === 0 ? "بدون هزینه" : `به مدت ${toFa(p.durationDays)} روز`}
                  </div>
                </div>

                {/* Highlights (top 4) */}
                <ul className="space-y-2 border-t border-base-300 pt-4 text-xs">
                  <Highlight text={`تا ${toFa(p.maxListings)} آگهی فعال`} />
                  <Highlight text={`${toFa(p.maxImages)} تصویر برای هر آگهی`} />
                  {p.maxVideos > 0 ? <Highlight text={`${toFa(p.maxVideos)} ویدیو`} /> : null}
                  {p.allowFeatured ? <Highlight text="نمایش ویژه" /> : null}
                  {p.allowLadder ? <Highlight text="نردبان و ارتقاء" /> : null}
                  {p.allowVirtualTour ? <Highlight text="تور مجازی ۳۶۰°" /> : null}
                </ul>

                <PurchaseButton packageId={p.id} isGold={isGold} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Comparison table */}
      <div className="mt-14">
        <h2 className="mb-1 text-xl font-extrabold text-base-content">مقایسه دقیق پکیج‌ها</h2>
        <p className="mb-4 text-sm text-base-content/60">تمام امکانات هر پکیج در یک نگاه</p>
        <div className="overflow-x-auto rounded-3xl border border-base-300 bg-base-100">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="border-b border-base-300 bg-base-200/60">
                <th className="p-4 text-base-content/70">امکانات</th>
                {list.map((p) => (
                  <th key={p.id} className={`p-4 text-center ${p.slug === "gold" ? "bg-success/10 text-success" : "text-base-content"}`}>
                    <div className="font-extrabold">{p.name}</div>
                    <div className="mt-1 text-[10px] font-num opacity-70">{p.price === 0 ? "رایگان" : formatPrice(Math.round(p.price * (1 - p.discountPercent / 100)))}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-base-200">
              {featureRows.map((f) => (
                <tr key={String(f.key)} className="hover:bg-base-200/60">
                  <td className="p-3 font-bold text-base-content"><span className="inline-flex items-center gap-2"><Icon name={f.icon} size={14} className="text-primary" />{f.label}</span></td>
                  {list.map((p) => {
                    const v = (p as unknown as Record<string, unknown>)[f.key as string];
                    return (
                      <td key={p.id} className={`p-3 text-center ${p.slug === "gold" ? "bg-success/10" : ""}`}>
                        {f.kind === "bool" ? (
                          v ? <span className="text-success">✓</span> : <span className="text-base-content/60">—</span>
                        ) : (
                          <span className="font-num font-bold text-base-content">{toFa(String(v ?? 0))}</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* FAQ callouts */}
      <div className="mt-14 grid gap-4 md:grid-cols-3">
        <FaqCard icon="Lock1" title="پرداخت امن" text="پرداخت از طریق درگاه رسمی زرین‌پال با رمزنگاری کامل." />
        <FaqCard icon="Wallet2" title="ضمانت بازگشت" text="اگر تا ۷ روز راضی نبودید، مبلغ به کیف پول شما بازمی‌گردد." />
        <FaqCard icon="Ticket" title="کد تخفیف" text="در صفحه پرداخت می‌توانید کد تخفیف خود را وارد کنید." />
      </div>

      {/* CTA */}
      <div className="mt-10 rounded-3xl bg-gradient-to-l bg-neutral bg-neutral p-8 text-white md:p-12">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div>
            <div className="text-2xl font-extrabold">آژانس هستید؟</div>
            <p className="mt-2 max-w-md text-sm text-white/75">پکیج آژانس با پروفایل اختصاصی، اسلایدر صفحه اول، تور مجازی و پشتیبانی ۲۴ ساعته را از دست ندهید.</p>
          </div>
          <Link href="/support" className="rounded-xl bg-base-100 px-6 py-3 text-sm font-bold text-base-content hover:bg-base-200">
            مشاوره رایگان <Icon name="Call" size={15} />
          </Link>
        </div>
      </div>
    </div>
  );
}

function Highlight({ text }: { text: string }) {
  return (
    <li className="flex items-center gap-2 text-base-content">
      <span className="grid h-4 w-4 place-items-center rounded-full bg-success/10 text-success"><Icon name="TickCircle" size={13} /></span>
      {text}
    </li>
  );
}

function FaqCard({ icon, title, text }: { icon: IconProps["name"]; title: string; text: string }) {
  return (
    <div className="rounded-2xl border border-base-300 bg-base-100 p-5 text-center">
      <div className="text-primary"><Icon name={icon} size={28} /></div>
      <div className="mt-2 font-bold text-base-content">{title}</div>
      <p className="mt-1 text-xs leading-6 text-base-content/60">{text}</p>
    </div>
  );
}
