import Link from "next/link";
import { db } from "@/db";
import { agencies } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { Icon } from "@/components/Icon";
import { formatJalali } from "@/lib/jalali";

export const dynamic = "force-dynamic";

export default async function AgencySubscriptionPage() {
  const user = (await getSessionUser())!;
  const [agency] = user.role === "admin"
    ? await db.select().from(agencies).limit(1)
    : await db.select().from(agencies).where(eq(agencies.ownerId, user.id)).limit(1);

  if (!agency) return null;
  const isActive = agency.subscriptionActive && (!agency.subscriptionExpiresAt || new Date(agency.subscriptionExpiresAt) > new Date());

  return (
    <div className="space-y-6">
      <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
        <Icon name="Crown1" size={26} color="#eab308" variant="Bold" />
        اشتراک آژانس
      </h1>
      <div className={`rounded-3xl p-8 text-white ${isActive ? "bg-gradient-to-br from-emerald-500 to-teal-600" : "bg-gradient-to-br from-slate-700 to-slate-900"}`}>
        <div className="text-xs opacity-80">وضعیت</div>
        <div className="mt-1 flex items-center gap-2 text-2xl font-extrabold">
          {isActive ? <><Icon name="TickCircle" size={26} color="white" variant="Bold" /> فعال</> : "غیرفعال"}
        </div>
        {agency.subscriptionExpiresAt ? (
          <div className="mt-2 text-sm opacity-90">اعتبار تا: <b className="font-num">{formatJalali(agency.subscriptionExpiresAt)}</b></div>
        ) : null}
        <div className="mt-6 flex gap-2">
          <Link href="/packages" className="rounded-xl bg-white px-4 py-2 text-xs font-bold text-slate-900">
            {isActive ? "تمدید / ارتقا" : "خرید اشتراک"}
          </Link>
          <Link href="/support" className="rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-bold text-white">پشتیبانی</Link>
        </div>
      </div>
    </div>
  );
}
