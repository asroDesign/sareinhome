import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { cities, inquiries, inquiryInvites, inquiryResponses, properties } from "@/db/schema";
import { and, eq, inArray } from "drizzle-orm";
import { findAvailableInquiryMatches } from "@/lib/inquiry-matching";
import { isInquiryAccepting } from "@/lib/inquiry";
import { formatJalali } from "@/lib/jalali";
import { toFa } from "@/lib/format";
import InquiryInviteForm from "./InquiryInviteForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "استعلام رزرو روزانه", robots: { index: false } };

export default async function InquiryInvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [invite] = await db.select().from(inquiryInvites).where(eq(inquiryInvites.token, token)).limit(1);
  if (!invite) notFound();

  const [inq] = await db.select({ i: inquiries, cityName: cities.name })
    .from(inquiries).leftJoin(cities, eq(inquiries.cityId, cities.id))
    .where(eq(inquiries.id, invite.inquiryId)).limit(1);
  if (!inq) notFound();

  const accepting = isInquiryAccepting(inq.i);
  const matches = accepting && inq.i.cityId
    ? await findAvailableInquiryMatches({ cityId: inq.i.cityId, checkIn: inq.i.checkIn, checkOut: inq.i.checkOut, guests: inq.i.guests })
    : [];
  const myProps = matches.filter((m) => m.hostId === invite.hostId);
  const propRows = myProps.length
    ? await db.select({ id: properties.id, title: properties.title, dailyPrice: properties.dailyPrice, coverImage: properties.coverImage })
        .from(properties).where(inArray(properties.id, myProps.map((m) => m.propertyId)))
    : [];
  const details = myProps.map((m) => ({
    id: m.propertyId, title: m.propertyTitle, dailyPrice: m.dailyPrice,
    coverImage: propRows.find((r) => r.id === m.propertyId)?.coverImage ?? null,
  }));

  // Properties this host has already offered for this inquiry (one offer per property).
  const respondedRows = await db.select({ propertyId: inquiryResponses.propertyId })
    .from(inquiryResponses).innerJoin(properties, eq(inquiryResponses.propertyId, properties.id))
    .where(and(eq(inquiryResponses.inquiryId, invite.inquiryId), eq(properties.userId, invite.hostId)));
  const respondedPropertyIds = [...new Set(respondedRows.map((r) => r.propertyId))];

  // "accepted" only means at least one offer was submitted; the host may still
  // offer for other properties until the window closes.
  const state = invite.status === "rejected" ? "rejected" : accepting ? "open" : "expired";

  return (
    <div className="mx-auto max-w-2xl space-y-4 px-4 py-10">
      <div className="overflow-hidden rounded-3xl border border-base-300 bg-base-100 shadow-sm">
        <div className="bg-gradient-to-l from-info to-primary p-6 text-white">
          <div className="text-xs opacity-80">استعلام رزرو اقامت روزانه • #{toFa(inq.i.id)}</div>
          <h1 className="mt-1 text-xl font-extrabold">درخواست رزرو از شما</h1>
          <div className="mt-4 grid gap-3 text-xs md:grid-cols-3">
            <Info label="شهر" value={inq.cityName ?? "—"} />
            <Info label="ورود" value={formatJalali(inq.i.checkIn)} />
            <Info label="خروج" value={formatJalali(inq.i.checkOut)} />
          </div>
          <div className="mt-3 flex flex-wrap gap-4 text-xs">
            <span>{toFa(inq.i.guests)} مهمان</span>
            {inq.i.budget ? <span>بودجه: {toFa(inq.i.budget)} تومان / شب</span> : null}
            {inq.i.needs ? <span>نیازها: {inq.i.needs}</span> : null}
          </div>
        </div>
        <div className="p-6">
          {state === "open" ? (
            details.length ? (
              <InquiryInviteForm token={token} properties={details} respondedPropertyIds={respondedPropertyIds} expiresAt={inq.i.expiresAt.toISOString()} />
            ) : (
              <p className="rounded-xl bg-warning/10 p-4 text-sm leading-7 text-warning">در حال حاضر اقامتگاه فعالی برای این بازه و ظرفیت در دسترس شما نیست.</p>
            )
          ) : state === "rejected" ? (
            <p className="rounded-xl bg-error/10 p-4 text-sm font-bold leading-7 text-error">این درخواست رد شده است.</p>
          ) : (
            <p className="rounded-xl bg-warning/10 p-4 text-sm font-bold leading-7 text-warning">مهلت ۲۰ دقیقه‌ای پاسخ به این استعلام پایان یافته است. پاسخ جدید ثبت نمی‌شود.</p>
          )}
        </div>
      </div>
      <p className="text-center text-[11px] text-base-content/65">این صفحه بدون ورود به پنل کار می‌کند. لینک فقط برای میزبان مقصد معتبر است.</p>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return <div className="rounded-lg bg-white/10 p-3"><div className="text-[10px] opacity-70">{label}</div><div className="mt-0.5 font-bold">{value}</div></div>;
}
