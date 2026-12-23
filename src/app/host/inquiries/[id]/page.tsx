import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { categories, cities, inquiries, inquiryResponses, properties } from "@/db/schema";
import { and, desc, eq, inArray } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { Icon } from "@/components/Icon";
import { formatPrice, toFa } from "@/lib/format";
import { formatJalali } from "@/lib/jalali";
import InquiryResponseForm from "./InquiryResponseForm";
import { findAvailableInquiryMatches } from "@/lib/inquiry-matching";
import { INQUIRY_WINDOW_MINUTES, expireStaleInquiries, isInquiryAccepting } from "@/lib/inquiry";
import InquiryCountdown from "./InquiryCountdown";

export const dynamic = "force-dynamic";

export default async function HostInquiryDetail({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user?.isVerified) notFound();
  const { id } = await params;
  await expireStaleInquiries();
  const [inq] = await db
    .select({ i: inquiries, cityName: cities.name })
    .from(inquiries)
    .leftJoin(cities, eq(inquiries.cityId, cities.id))
    .where(eq(inquiries.id, Number(id)))
    .limit(1);
  if (!inq) notFound();
  const accepting = isInquiryAccepting(inq.i);

  const matches = inq?.i.cityId ? await findAvailableInquiryMatches({
    cityId: inq.i.cityId, checkIn: inq.i.checkIn, checkOut: inq.i.checkOut, guests: inq.i.guests,
  }) : [];
  if (user.role !== "admin" && !matches.some((match) => match.hostId === user.id)) notFound();
  const eligibleIds = matches.filter((match) => match.hostId === user.id).map((match) => match.propertyId);

  // Only show the signed-in host's listings that still match the requested dates and capacity.
  const myProps = await db
    .select({ id: properties.id, title: properties.title, dailyPrice: properties.dailyPrice, cover: properties.coverImage })
    .from(properties)
    .innerJoin(categories, eq(properties.categoryId, categories.id))
    .where(and(
      eq(categories.dealType, "daily"),
      inq.i.cityId ? eq(properties.cityId, inq.i.cityId) : eq(categories.dealType, "daily"),
      user.role === "admin" ? undefined as never : eq(properties.userId, user.id),
      user.role === "admin" ? undefined as never : inArray(properties.id, eligibleIds),
    ));

  // Existing responses by this host
  const propertyIds = myProps.map((p) => p.id);
  const myResponses = propertyIds.length
    ? await db
        .select()
        .from(inquiryResponses)
        .where(and(eq(inquiryResponses.inquiryId, inq.i.id)))
        .orderBy(desc(inquiryResponses.createdAt))
    : [];
  const respondedPropIds = new Set(myResponses.filter((r) => propertyIds.includes(r.propertyId)).map((r) => r.propertyId));

  return (
    <div className="space-y-6">
      <div>
        <Link href="/host" className="text-xs text-base-content/60 hover:text-primary"><Icon name="ArrowRight2" size={18} className="inline-block align-middle" /> بازگشت</Link>
        <h1 className="mt-2 flex items-center gap-2 ds-title text-base-content"><Icon name="MessageQuestion" size={23} className="text-primary" /> پاسخ به استعلام رزرو</h1>
      </div>

      <div className="grid gap-3 rounded-box bg-primary p-6 text-white md:grid-cols-4">
        <div>
          <div className="text-xs opacity-80">درخواست‌دهنده</div>
          <div className="mt-1 font-medium">{inq.i.requesterName}</div>
          <div className="text-xs opacity-80 font-num">{inq.i.requesterPhone}</div>
        </div>
        <div>
          <div className="text-xs opacity-80">شهر</div>
          <div className="mt-1 font-medium">{inq.cityName ?? "—"}</div>
        </div>
        <div>
          <div className="text-xs opacity-80">تاریخ</div>
          <div className="mt-1 text-sm font-medium font-num">{formatJalali(inq.i.checkIn)} تا {formatJalali(inq.i.checkOut)}</div>
        </div>
        <div>
          <div className="text-xs opacity-80">نفرات / بودجه</div>
          <div className="mt-1 text-sm font-medium">{toFa(inq.i.guests)} نفر • {inq.i.budget ? formatPrice(inq.i.budget) : "بدون بودجه ثابت"}</div>
        </div>
        {inq.i.needs ? (
          <div className="md:col-span-4 rounded-box bg-white/10 p-3 text-sm">
            <div className="text-xs opacity-80">امکانات مورد نیاز:</div>
            <div className="mt-1">{inq.i.needs}</div>
          </div>
        ) : null}
      </div>

      {accepting ? (
        <InquiryCountdown expiresAt={inq.i.expiresAt.toISOString()} windowMinutes={INQUIRY_WINDOW_MINUTES} />
      ) : (
        <div className="rounded-box border border-warning/30 bg-warning/10 p-4 text-sm font-medium leading-7 text-warning">
          مهلت {INQUIRY_WINDOW_MINUTES} دقیقه‌ای پاسخ به این استعلام پایان یافته است. پیشنهاد جدید ثبت نمی‌شود.
        </div>
      )}

      <div>
        <h2 className="mb-3 font-medium text-base-content">اقامتگاه‌های شما در این شهر</h2>
        {myProps.length === 0 ? (
          <div className="rounded-box border border-dashed border-base-300 bg-base-100 p-10 text-center">
            <Icon name="SearchNormal1" size={34} className="mx-auto text-base-content/65" />
            <div className="mt-3 font-medium text-base-content">شما اقامتگاهی در این شهر ندارید</div>
            <div className="mt-1 text-xs text-base-content/60">فقط برای درخواست‌های در شهر اقامتگاه‌های خود می‌توانید پاسخ دهید.</div>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {myProps.map((p) => (
              <div key={p.id} className="rounded-box shadow-md bg-base-100 p-4">
                <div className="flex items-center gap-3">
                  {p.cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.cover} alt="" className="h-16 w-20 rounded-field object-cover" />
                  ) : null}
                  <div className="min-w-0 flex-1">
                    <div className="line-clamp-2 text-sm font-medium text-base-content">{p.title}</div>
                    <div className="mt-1 text-xs font-num text-base-content">{formatPrice(p.dailyPrice)}/شب</div>
                  </div>
                </div>
                {respondedPropIds.has(p.id) ? (
                  <div className="mt-3 rounded-field bg-primary/10 p-2 text-center text-xs font-medium text-primary">
                    <Icon name="TickCircle" size={15} /> برای این اقامتگاه پاسخ داده‌اید
                  </div>
                ) : !accepting ? (
                  <div className="mt-3 rounded-field bg-warning/10 p-2 text-center text-xs font-medium text-warning">مهلت پاسخ پایان یافته است</div>
                ) : (
                  <InquiryResponseForm
                    inquiryId={inq.i.id}
                    propertyId={p.id}
                    defaultPrice={p.dailyPrice ?? 0}
                    hostName={user.name}
                    hostPhone={user.phone}
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
