import { asc, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { agencies, packages, users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { listCategories, listCities } from "@/lib/queries";
import { PageHeader } from "../../_ui";
import SubmitForm from "@/app/submit/SubmitForm";

export const dynamic = "force-dynamic";

export default async function NewDailyListingAdminPage() {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") redirect("/login?next=/admin/daily-listings/new");

  const [allCategories, cityRows, agencyRows, ownerRows, packageRows] = await Promise.all([
    listCategories(),
    listCities(),
    db.select({ id: agencies.id, name: agencies.name, slug: agencies.slug, ownerId: agencies.ownerId, subscriptionActive: agencies.subscriptionActive, subscriptionExpiresAt: agencies.subscriptionExpiresAt }).from(agencies).orderBy(asc(agencies.name)),
    db.select({ id: users.id, name: users.name, phone: users.phone }).from(users).orderBy(asc(users.name)),
    db.select().from(packages).where(eq(packages.isActive, true)).orderBy(asc(packages.price)),
  ]);
  const dailyCategories = allCategories.filter((category) => category.dealType === "daily");

  return (
    <div className="space-y-6">
      <PageHeader title="افزودن اقامتگاه روزانه" icon="House2" subtitle="فرم چندمرحله‌ای ثبت اقامتگاه با امکانات، رسانه‌ها و تنظیمات رزرو." />
      {!dailyCategories.length || !cityRows.length || !ownerRows.length ? (
        <div role="alert" className="alert alert-warning text-sm">
          ابتدا دست‌کم یک دستهٔ اجارهٔ روزانه، یک شهر و یک حساب کاربری تعریف کنید.
        </div>
      ) : (
        <SubmitForm
          currentUser={{ id: admin.id, name: admin.name, phone: admin.phone, role: admin.role }}
          isAgencyOnly={false}
          adminMode
          adminSuccessHref="/admin/daily-listings"
          editorMode="offline"
          adminOwners={ownerRows}
          ownedAgencies={agencyRows}
          categories={dailyCategories.map((category) => ({ id: category.id, name: category.name, slug: category.slug, dealType: category.dealType, isPaid: category.isPaid, requiresPackage: category.requiresPackage, freeListingPrice: category.freeListingPrice }))}
          cities={cityRows.map((city) => ({ id: city.id, name: city.name, slug: city.slug, provinceName: city.provinceName ?? "" }))}
          packages={packageRows.map((pkg) => ({ id: pkg.id, name: pkg.name, price: pkg.price, durationDays: pkg.durationDays, maxImages: pkg.maxImages, maxVideos: pkg.maxVideos, allowVirtualTour: pkg.allowVirtualTour, allowFeatured: pkg.allowFeatured }))}
        />
      )}
    </div>
  );
}
