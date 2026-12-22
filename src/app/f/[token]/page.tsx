import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/db";
import { agencies, caseFileItems, caseFiles, cities, properties } from "@/db/schema";
import { asc, eq, sql } from "drizzle-orm";
import { formatArea, formatPrice, toFa } from "@/lib/format";
import { formatJalali } from "@/lib/jalali";
import { Icon } from "@/components/Icon";
import ClientReaction from "./ClientReaction";
import { propertyHref } from "@/lib/property-url";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ token: string }> }): Promise<Metadata> {
  const { token } = await params;
  const [cf] = await db.select().from(caseFiles).where(eq(caseFiles.shareToken, token)).limit(1);
  if (!cf) return { title: "فایل یافت نشد" };
  return { title: cf.title, robots: { index: false, follow: false } };
}

export default async function CaseFileSharePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [cf] = await db.select().from(caseFiles).where(eq(caseFiles.shareToken, token)).limit(1);
  if (!cf) notFound();

  // Increment view count
  await db.update(caseFiles).set({
    viewsCount: sql`${caseFiles.viewsCount} + 1`,
    lastViewedAt: new Date(),
  }).where(eq(caseFiles.id, cf.id));

  const [agency] = await db.select().from(agencies).where(eq(agencies.id, cf.agencyId)).limit(1);
  const items = await db
    .select({ i: caseFileItems, p: properties, cityName: cities.name })
    .from(caseFileItems)
    .innerJoin(properties, eq(caseFileItems.propertyId, properties.id))
    .leftJoin(cities, eq(properties.cityId, cities.id))
    .where(eq(caseFileItems.caseFileId, cf.id))
    .orderBy(asc(caseFileItems.sortOrder), asc(caseFileItems.id));

  const theme = themeStyles(cf.theme);

  return (
    <div className="min-h-screen bg-base-200/60">
      {/* Hero */}
      <section className={`bg-gradient-to-br ${theme.gradient} px-4 py-12 text-white md:py-16`}>
        <div className="mx-auto max-w-4xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[11px] font-bold backdrop-blur">
            <Icon name="Folder2" size={14} color="white" variant="Bold" />
            پرزنتیشن اختصاصی
          </div>
          <h1 className="text-3xl font-extrabold leading-relaxed md:text-4xl">{cf.title}</h1>
          {cf.description ? <p className="mt-3 text-sm leading-8 text-white/85 md:max-w-2xl">{cf.description}</p> : null}
          <div className="mt-6 flex flex-wrap items-center gap-4 text-xs">
            {cf.clientName ? (
              <div className="flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 backdrop-blur">
                <Icon name="User" size={14} color="white" variant="Bold" />
                <span className="font-bold">{cf.clientName}</span>
              </div>
            ) : null}
            {agency ? (
              <Link href={`/agencies/${agency.slug}`} className="flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 backdrop-blur hover:bg-white/25">
                <Icon name="Buildings2" size={14} color="white" variant="Bold" />
                <span>ارائه‌شده توسط: <b>{agency.name}</b></span>
              </Link>
            ) : null}
            <div className="flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 backdrop-blur">
              <Icon name="Home2" size={14} color="white" variant="Bold" />
              <span className="font-num">{toFa(items.length)} ملک</span>
            </div>
            <div className="flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 backdrop-blur">
              <Icon name="Calendar1" size={14} color="white" variant="Bold" />
              <span className="font-num">{formatJalali(cf.createdAt)}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Items */}
      <div className="mx-auto max-w-4xl px-4 py-8">
        {items.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-base-300 bg-base-100 p-16 text-center">
            <Icon name="House2" size={56} color="#cbd5e1" />
            <div className="mt-4 font-bold text-base-content">هنوز ملکی به این فایل اضافه نشده</div>
          </div>
        ) : (
          <div className="space-y-4">
            {items.map((it, idx) => (
              <div key={it.i.id} className="overflow-hidden rounded-3xl border border-base-300 bg-base-100 shadow-sm">
                <div className="md:flex">
                  {it.p.coverImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={it.p.coverImage} alt={it.p.title} className="h-56 w-full object-cover md:h-auto md:w-72" />
                  ) : null}
                  <div className="flex-1 p-5">
                    <div className="mb-2 flex items-center justify-between">
                      <div className={`grid h-8 w-8 place-items-center rounded-lg ${theme.badge} text-xs font-extrabold text-white font-num`}>
                        {toFa(idx + 1)}
                      </div>
                      <div className="flex flex-wrap gap-1 text-[10px]">
                        {it.p.isFeatured ? <span className="inline-flex items-center gap-1 rounded-md bg-warning/10 px-2 py-0.5 font-bold text-warning"><Icon name="Star1" size={12} /> ویژه</span> : null}
                        {it.p.isVerified ? <span className="inline-flex items-center gap-1 rounded-md bg-success/10 px-2 py-0.5 font-bold text-success"><Icon name="TickCircle" size={12} /> تایید</span> : null}
                      </div>
                    </div>
                    <h3 className="text-lg font-extrabold leading-relaxed text-base-content">{it.p.title}</h3>
                    {it.cityName ? <div className="mt-1 flex items-center gap-1 text-xs text-base-content/60"><Icon name="MapPin" size={13} /> {it.cityName}</div> : null}

                    <div className="mt-4 grid grid-cols-3 gap-2 text-center text-[11px]">
                      <MiniStat label="متراژ" value={formatArea(it.p.area)} />
                      <MiniStat label="خواب" value={it.p.rooms ? toFa(it.p.rooms) : "—"} />
                      <MiniStat label="طبقه" value={it.p.floor !== null ? toFa(it.p.floor) : "—"} />
                    </div>

                    <div className={`mt-4 rounded-xl ${theme.priceBox} p-3 text-center`}>
                      <div className={`text-lg font-extrabold ${theme.priceText} font-num`}>
                        {it.p.dailyPrice ? `${formatPrice(it.p.dailyPrice)} / شب`
                          : it.p.rentPrice ? `ود ${formatPrice(it.p.mortgagePrice)} + اجاره ${formatPrice(it.p.rentPrice)}`
                          : it.p.mortgagePrice ? `رهن ${formatPrice(it.p.mortgagePrice)}`
                          : formatPrice(it.p.price)}
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <Link href={propertyHref(it.p.slug)} target="_blank" className={`flex items-center gap-1 rounded-lg ${theme.button} px-4 py-2 text-xs font-bold text-white`}>
                        <Icon name="Eye" size={14} color="white" />
                        مشاهده جزئیات
                      </Link>
                      <ClientReaction shareToken={token} itemId={it.i.id} current={it.i.clientReaction} currentNote={it.i.clientNote} accent={theme.button} />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-10 rounded-2xl border border-base-300 bg-base-100 p-6 text-center">
          <div className="text-sm font-bold text-base-content">مشاور شما در دسترس است</div>
          <p className="mt-1 text-xs text-base-content/60">هر سوالی داشتید، از طریق راه‌های زیر با ما در تماس باشید.</p>
          {agency ? (
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <a href={`tel:${agency.phone}`} className={`flex items-center gap-2 rounded-xl ${theme.button} px-5 py-2.5 text-sm font-bold text-white`}>
                <Icon name="Call" size={16} color="white" variant="Bold" />
                {agency.phone}
              </a>
              <Link href={`/agencies/${agency.slug}`} className="rounded-xl border border-base-300 bg-base-100 px-5 py-2.5 text-sm font-bold text-base-content hover:bg-base-200/60">
                صفحه آژانس
              </Link>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-base-200/60 p-2">
      <div className="text-[10px] text-base-content/60">{label}</div>
      <div className="font-bold text-base-content font-num">{value}</div>
    </div>
  );
}

function themeStyles(t: string) {
  const map: Record<string, { gradient: string; badge: string; button: string; priceBox: string; priceText: string }> = {
    emerald: { gradient: "from-success to-secondary", badge: "bg-success", button: "bg-success hover:bg-success", priceBox: "bg-success/10", priceText: "text-success" },
    indigo: { gradient: "from-info to-primary", badge: "bg-info", button: "bg-info hover:bg-info", priceBox: "bg-info/10", priceText: "text-info" },
    amber: { gradient: "from-warning to-accent", badge: "bg-warning", button: "bg-warning hover:bg-warning", priceBox: "bg-warning/10", priceText: "text-warning" },
    rose: { gradient: "from-error to-warning", badge: "bg-error", button: "bg-error hover:bg-error", priceBox: "bg-error/10", priceText: "text-error" },
    slate: { gradient: "bg-neutral bg-neutral", badge: "bg-neutral", button: "bg-neutral hover:bg-neutral", priceBox: "bg-base-200", priceText: "text-base-content" },
  };
  return map[t] ?? map.emerald;
}
