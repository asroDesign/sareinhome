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
    <div className="min-h-screen bg-slate-50">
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
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-16 text-center">
            <Icon name="House2" size={56} color="#cbd5e1" />
            <div className="mt-4 font-bold text-slate-800">هنوز ملکی به این فایل اضافه نشده</div>
          </div>
        ) : (
          <div className="space-y-4">
            {items.map((it, idx) => (
              <div key={it.i.id} className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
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
                        {it.p.isFeatured ? <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 font-bold text-amber-700"><Icon name="Star1" size={12} /> ویژه</span> : null}
                        {it.p.isVerified ? <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 font-bold text-emerald-700"><Icon name="TickCircle" size={12} /> تایید</span> : null}
                      </div>
                    </div>
                    <h3 className="text-lg font-extrabold leading-relaxed text-slate-900">{it.p.title}</h3>
                    {it.cityName ? <div className="mt-1 flex items-center gap-1 text-xs text-slate-500"><Icon name="MapPin" size={13} /> {it.cityName}</div> : null}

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

        <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 text-center">
          <div className="text-sm font-bold text-slate-800">مشاور شما در دسترس است</div>
          <p className="mt-1 text-xs text-slate-500">هر سوالی داشتید، از طریق راه‌های زیر با ما در تماس باشید.</p>
          {agency ? (
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <a href={`tel:${agency.phone}`} className={`flex items-center gap-2 rounded-xl ${theme.button} px-5 py-2.5 text-sm font-bold text-white`}>
                <Icon name="Call" size={16} color="white" variant="Bold" />
                {agency.phone}
              </a>
              <Link href={`/agencies/${agency.slug}`} className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50">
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
    <div className="rounded-lg bg-slate-50 p-2">
      <div className="text-[10px] text-slate-500">{label}</div>
      <div className="font-bold text-slate-700 font-num">{value}</div>
    </div>
  );
}

function themeStyles(t: string) {
  const map: Record<string, { gradient: string; badge: string; button: string; priceBox: string; priceText: string }> = {
    emerald: { gradient: "from-emerald-600 to-teal-700", badge: "bg-emerald-600", button: "bg-emerald-600 hover:bg-emerald-700", priceBox: "bg-emerald-50", priceText: "text-emerald-700" },
    indigo: { gradient: "from-indigo-600 to-purple-700", badge: "bg-indigo-600", button: "bg-indigo-600 hover:bg-indigo-700", priceBox: "bg-indigo-50", priceText: "text-indigo-700" },
    amber: { gradient: "from-amber-500 to-orange-600", badge: "bg-amber-600", button: "bg-amber-600 hover:bg-amber-700", priceBox: "bg-amber-50", priceText: "text-amber-700" },
    rose: { gradient: "from-rose-500 to-pink-600", badge: "bg-rose-600", button: "bg-rose-600 hover:bg-rose-700", priceBox: "bg-rose-50", priceText: "text-rose-700" },
    slate: { gradient: "from-slate-800 to-slate-950", badge: "bg-slate-800", button: "bg-slate-800 hover:bg-slate-900", priceBox: "bg-slate-100", priceText: "text-slate-800" },
  };
  return map[t] ?? map.emerald;
}
