import { notFound, redirect } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { agencies, packages, properties, users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { listCategories, listCities } from "@/lib/queries";
import SubmitForm from "@/app/submit/SubmitForm";
import { PageHeader } from "../../../_ui";
import ExpiryCard, { RenewalHistory } from "./ExpiryCard";
import { listPropertyRenewals } from "@/lib/property-renewal";

export const dynamic = "force-dynamic";

const statusOptions = new Set(["pending", "published", "draft", "rejected", "archived", "expired"]);

export default async function EditPropertyAdminPage({ params }: { params: Promise<{ id: string }> }) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "admin") redirect("/login?next=/admin/properties");
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id < 1) notFound();
  const [property] = await db.select().from(properties).where(eq(properties.id, id)).limit(1);
  if (!property) notFound();

  const [categoryRows, cityRows, agencyRows, ownerRows, packageRows] = await Promise.all([
    listCategories(),
    listCities(),
    db.select({ id: agencies.id, name: agencies.name, slug: agencies.slug, ownerId: agencies.ownerId, subscriptionActive: agencies.subscriptionActive, subscriptionExpiresAt: agencies.subscriptionExpiresAt })
      .from(agencies).orderBy(asc(agencies.name)),
    db.select({ id: users.id, name: users.name, phone: users.phone }).from(users).orderBy(asc(users.name)),
    db.select().from(packages).where(eq(packages.isActive, true)).orderBy(asc(packages.price)),
  ]);
  const [propertyOwner] = property.userId ? await db.select({ name: users.name, phone: users.phone }).from(users).where(eq(users.id, property.userId)).limit(1) : [];
  const renewals = await listPropertyRenewals(property.id);
  const images = property.images ?? [];
  const videos = property.videos ?? [];
  const selectedPackage = packageRows.find((item) => item.maxImages >= images.length && item.maxVideos >= videos.length && (!property.virtualTourUrl || item.allowVirtualTour)) ?? packageRows[0];

  return (
    <div className="space-y-6">
      <PageHeader title={`ویرایش آگهی: ${property.title}`} subtitle="فرم ثبت آگهی سایت با اطلاعات فعلی آگهی پر شده است." />
      <ExpiryCard id={property.id} title={property.title} expiresAt={property.expiresAt ? property.expiresAt.toISOString() : null} status={property.status} />
      <RenewalHistory rows={renewals} />
      <SubmitForm
        currentUser={{ id: admin.id, name: admin.name, phone: admin.phone, role: admin.role }}
        isAgencyOnly={false}
        adminMode
        editorMode="offline"
        editId={property.id}
        initialListingBy={property.agencyId ? "agency" : "personal"}
        initialAgencyId={property.agencyId}
        initialOwnerId={property.userId}
        initialPackageId={selectedPackage?.id}
        initialStatus={statusOptions.has(property.status) ? property.status as "pending" | "published" | "draft" | "rejected" | "archived" | "expired" : "pending"}
        initialForm={{
          categoryId: property.categoryId,
          cityId: property.cityId,
          title: property.title,
          description: property.description,
          address: property.address ?? "",
          lat: property.lat ?? "",
          lng: property.lng ?? "",
          area: property.area ?? 0,
          landArea: property.landArea ?? 0,
          rooms: property.rooms ?? 0,
          bathrooms: property.bathrooms ?? 0,
          floor: property.floor ?? 0,
          totalFloors: property.totalFloors ?? 0,
          yearBuilt: property.yearBuilt ?? 1400,
          documentType: property.documentType ?? "تک برگ",
          direction: property.direction ?? "جنوبی",
          price: property.price ?? 0,
          rentPrice: property.rentPrice ?? 0,
          mortgagePrice: property.mortgagePrice ?? 0,
          dailyPrice: property.dailyPrice ?? 0,
          bookingCommissionRate: property.bookingCommissionRate ?? 10,
          maxGuests: property.maxGuests ?? 0,
          maxCars: property.maxCars ?? 0,
          askGuestCount: property.askGuestCount,
          askCarCount: property.askCarCount,
          features: property.features ?? [],
          coverImage: property.coverImage ?? "",
          images,
          videos,
          virtualTourUrl: property.virtualTourUrl ?? "",
          floorPlanUrl: property.floorPlanUrl ?? "",
          threeDModelUrl: property.threeDModelUrl ?? "",
          brochureUrl: property.brochureUrl ?? "",
          ownerName: propertyOwner?.name ?? admin.name,
          ownerPhone: propertyOwner?.phone ?? admin.phone,
        }}
        adminOwners={ownerRows}
        ownedAgencies={agencyRows}
        categories={categoryRows.map((category) => ({ id: category.id, name: category.name, slug: category.slug, dealType: category.dealType, isPaid: category.isPaid, requiresPackage: category.requiresPackage, freeListingPrice: category.freeListingPrice }))}
        cities={cityRows.map((city) => ({ id: city.id, name: city.name, slug: city.slug, provinceName: city.provinceName ?? "" }))}
        packages={packageRows.map((pkg) => ({ id: pkg.id, name: pkg.name, price: pkg.price, durationDays: pkg.durationDays, maxImages: pkg.maxImages, maxVideos: pkg.maxVideos, allowVirtualTour: pkg.allowVirtualTour, allowFeatured: pkg.allowFeatured }))}
      />
    </div>
  );
}
