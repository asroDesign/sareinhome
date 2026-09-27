import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { agencies, caseFileItems, caseFiles, cities, properties } from "@/db/schema";
import { asc, eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { Icon } from "@/components/Icon";
import { toFa, formatPrice } from "@/lib/format";
import { formatJalali } from "@/lib/jalali";
import CaseFileEditor from "./CaseFileEditor";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "ویرایش فایل مشتری", robots: { index: false } };

export default async function CaseFileDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = (await getSessionUser())!;
  const { id } = await params;
  const [cf] = await db.select().from(caseFiles).where(eq(caseFiles.id, Number(id))).limit(1);
  if (!cf) notFound();

  // Ownership check
  if (user.role !== "admin") {
    const [agency] = await db.select().from(agencies).where(eq(agencies.id, cf.agencyId)).limit(1);
    if (!agency || agency.ownerId !== user.id) notFound();
  }

  const items = await db
    .select({
      i: caseFileItems, p: properties, cityName: cities.name,
    })
    .from(caseFileItems)
    .innerJoin(properties, eq(caseFileItems.propertyId, properties.id))
    .leftJoin(cities, eq(properties.cityId, cities.id))
    .where(eq(caseFileItems.caseFileId, cf.id))
    .orderBy(asc(caseFileItems.sortOrder), asc(caseFileItems.id));

  const shareUrl = `${(process.env.APP_URL ?? "")}/f/${cf.shareToken}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/agency/case-files" className="text-xs text-slate-500 hover:text-emerald-700">← بازگشت به لیست</Link>
          <h1 className="mt-2 flex items-center gap-2 text-2xl font-extrabold text-slate-900">
            <Icon name="Folder2" size={26} color="#059669" variant="Bold" />
            {cf.title}
          </h1>
          {cf.clientName ? (
            <div className="mt-1 flex items-center gap-2 text-sm text-slate-500">
              <Icon name="User" size={14} color="#64748b" />
              <span>{cf.clientName}</span>
              {cf.clientPhone ? <span className="font-num">• {cf.clientPhone}</span> : null}
            </div>
          ) : null}
        </div>
        <div className="text-left">
          <div className="text-[10px] text-slate-500">تاریخ ایجاد</div>
          <div className="text-xs font-bold text-slate-700 font-num">{formatJalali(cf.createdAt)}</div>
        </div>
      </div>

      {/* Share link banner */}
      <div className="rounded-2xl border border-emerald-200 bg-gradient-to-l from-emerald-50 to-teal-50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-bold text-emerald-900">
              <Icon name="Send2" size={16} color="#059669" variant="Bold" />
              لینک اشتراک با مشتری
            </div>
            <p className="mt-1 text-[11px] text-emerald-700">این لینک را برای مشتری خود ارسال کنید. نیاز به ورود نیست.</p>
          </div>
          <CaseFileEditor.CopyLink shareToken={cf.shareToken} shareUrl={shareUrl} />
        </div>
      </div>

      {/* Stats row */}
      <div className="grid gap-3 md:grid-cols-4">
        <Stat icon="House2" color="from-emerald-500 to-teal-600" label="تعداد املاک" value={toFa(items.length)} />
        <Stat icon="Eye" color="from-indigo-500 to-purple-600" label="بازدید مشتری" value={toFa(cf.viewsCount)} />
        <Stat icon="LikeShapes" color="from-amber-500 to-orange-600" label="پسندیده" value={toFa(items.filter((x) => x.i.clientReaction === "liked" || x.i.clientReaction === "interested").length)} />
        <Stat icon="Dislike" color="from-rose-500 to-pink-600" label="نپسندیده" value={toFa(items.filter((x) => x.i.clientReaction === "disliked" || x.i.clientReaction === "rejected").length)} />
      </div>

      {/* Items editor */}
      <CaseFileEditor caseFileId={cf.id} initial={items.map((it) => ({
        id: it.i.id,
        propertyId: it.p.id,
        title: it.p.title,
        slug: it.p.slug,
        cover: it.p.coverImage,
        price: it.p.price,
        rentPrice: it.p.rentPrice,
        mortgagePrice: it.p.mortgagePrice,
        dailyPrice: it.p.dailyPrice,
        area: it.p.area,
        rooms: it.p.rooms,
        cityName: it.cityName,
        agentNote: it.i.agentNote,
        clientReaction: it.i.clientReaction,
        clientNote: it.i.clientNote,
      }))} />
    </div>
  );
}

function Stat({ icon, color, label, value }: { icon: Parameters<typeof Icon>[0]["name"]; color: string; label: string; value: string }) {
  return (
    <div className={`rounded-2xl bg-gradient-to-br ${color} p-4 text-white`}>
      <div className="flex items-center justify-between">
        <Icon name={icon} size={22} color="white" variant="Bold" />
        <span className="text-xs opacity-80">{label}</span>
      </div>
      <div className="mt-2 text-2xl font-extrabold font-num">{value}</div>
    </div>
  );
}
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const _touch = formatPrice;
