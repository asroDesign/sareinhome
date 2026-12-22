import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import SubmitForm from "./SubmitForm";
import { listCategories, listCities } from "@/lib/queries";
import { SITE_URL } from "@/lib/constants";
import { db } from "@/db";
import { agencies, packages } from "@/db/schema";
import { and, eq, gt, isNull, or } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "ثبت آگهی رایگان",
  description: "آگهی خرید، فروش، رهن، اجاره و رزرو روزانه ملک خود را رایگان در املاک‌یاب ثبت کنید.",
  alternates: { canonical: `${SITE_URL}/submit` },
};

export default async function Page() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/submit");

  const [cats, cities, pkgs] = await Promise.all([
    listCategories(),
    listCities(),
    db.select().from(packages).where(eq(packages.isActive, true)),
  ]);

  // If user is an agency owner, load only their own agency & subscription status
  let ownedAgencies: Array<{ id: number; name: string; slug: string; subscriptionActive: boolean; subscriptionExpiresAt: Date | null }> = [];
  if (user.role === "agency" || user.role === "admin") {
    const rows = await db
      .select({
        id: agencies.id, name: agencies.name, slug: agencies.slug,
        subscriptionActive: agencies.subscriptionActive,
        subscriptionExpiresAt: agencies.subscriptionExpiresAt,
      })
      .from(agencies)
      .where(user.role === "admin"
        ? or(isNull(agencies.ownerId), eq(agencies.ownerId, user.id))!
        : eq(agencies.ownerId, user.id));
    ownedAgencies = rows;
  }

  // For agencies, subscription must be active AND not expired
  const hasActiveSub = ownedAgencies.some(
    (a) => a.subscriptionActive && (!a.subscriptionExpiresAt || new Date(a.subscriptionExpiresAt) > new Date())
  );

  const isAgencyOnly = user.role === "agency"; // agency users can only post for their own agency
  const requiresAgencySub = isAgencyOnly;
  const blockedForAgency = requiresAgencySub && !hasActiveSub;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-4">
        <nav className="text-xs text-base-content/60">
          <Link href="/" className="hover:text-success">خانه</Link> / <span className="text-base-content">ثبت آگهی</span>
        </nav>
        <h1 className="mt-3 text-2xl font-extrabold text-base-content">ثبت آگهی جدید</h1>
        <p className="mt-1 text-sm text-base-content/60">اطلاعات ملک خود را کامل وارد کنید تا در سریع‌ترین زمان منتشر شود.</p>
      </div>

      {blockedForAgency ? (
        <div className="rounded-3xl border border-warning/30 bg-warning/10 p-8 text-center">
          <div className="text-warning"><Icon name="Lock1" size={42} /></div>
          <div className="mt-3 text-lg font-extrabold text-warning">اشتراک آژانس شما فعال نیست</div>
          <p className="mt-2 text-sm text-warning">
            برای ثبت آگهی به عنوان آژانس، ابتدا باید اشتراک فعال داشته باشید.
            پس از خرید پکیج، مدیر باید اشتراک شما را فعال کند.
          </p>
          <div className="mt-6 flex justify-center gap-2">
            <Link href="/packages" className="btn btn-warning btn-sm"><Icon name="Gift" size={15} /> خرید پکیج اشتراک</Link>
            <Link href="/support" className="btn btn-outline btn-sm"><Icon name="Call" size={15} /> پشتیبانی</Link>
          </div>
        </div>
      ) : (
        <SubmitForm
          currentUser={{ id: user.id, name: user.name, phone: user.phone, role: user.role }}
          isAgencyOnly={isAgencyOnly}
          ownedAgencies={ownedAgencies}
          categories={cats.map((c) => ({
            id: c.id, name: c.name, slug: c.slug, dealType: c.dealType,
            isPaid: c.isPaid, requiresPackage: c.requiresPackage, freeListingPrice: c.freeListingPrice,
          }))}
          cities={cities.map((c) => ({ id: c.id, name: c.name, slug: c.slug, provinceName: c.provinceName }))}
          packages={pkgs.map((p) => ({
            id: p.id,
            name: p.name,
            price: p.price,
            durationDays: p.durationDays,
            maxImages: p.maxImages,
            maxVideos: p.maxVideos,
            allowVirtualTour: p.allowVirtualTour,
            allowFeatured: p.allowFeatured,
          }))}
        />
      )}
    </div>
  );
}

// silence unused
void and; void gt;
