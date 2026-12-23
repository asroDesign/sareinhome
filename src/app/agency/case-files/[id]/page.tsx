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
import { StatCard } from "@/components/ui";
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
          <Link href="/agency/case-files" className="text-xs text-base-content/60 hover:text-primary"><Icon name="ArrowRight2" size={18} className="inline-block align-middle" /> بازگشت به لیست</Link>
          <h1 className="mt-2 flex items-center gap-2 ds-title text-base-content">
            <Icon name="Folder2" size={26} color="#059669" />
            {cf.title}
          </h1>
          {cf.clientName ? (
            <div className="mt-1 flex items-center gap-2 text-sm text-base-content/60">
              <Icon name="User" size={14} color="#64748b" />
              <span>{cf.clientName}</span>
              {cf.clientPhone ? <span className="font-num">• {cf.clientPhone}</span> : null}
            </div>
          ) : null}
        </div>
        <div className="text-left">
          <div className="text-2xs text-base-content/60">تاریخ ایجاد</div>
          <div className="text-xs font-medium text-base-content font-num">{formatJalali(cf.createdAt)}</div>
        </div>
      </div>

      {/* Share link banner */}
      <div className="rounded-field border border-base-300 bg-base-100 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-medium text-primary">
              <Icon name="Send2" size={16} color="#059669" />
              لینک اشتراک با مشتری
            </div>
            <p className="mt-1 text-xs text-primary">این لینک را برای مشتری خود ارسال کنید. نیاز به ورود نیست.</p>
          </div>
          <CaseFileEditor.CopyLink shareToken={cf.shareToken} shareUrl={shareUrl} />
        </div>
      </div>

      {/* Stats row */}
      <div className="grid gap-3 md:grid-cols-4">
        <StatCard label="تعداد املاک" value={toFa(items.length)} icon="House2" />
        <StatCard label="بازدید مشتری" value={toFa(cf.viewsCount)} icon="Eye" />
        <StatCard label="پسندیده" value={toFa(items.filter((x) => x.i.clientReaction === "liked" || x.i.clientReaction === "interested").length)} icon="LikeShapes" tone="success" />
        <StatCard label="نپسندیده" value={toFa(items.filter((x) => x.i.clientReaction === "disliked" || x.i.clientReaction === "rejected").length)} icon="Dislike" tone="error" />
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

