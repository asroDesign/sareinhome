import { db } from "@/db";
import { categories, properties } from "@/db/schema";
import { and, desc, eq, gt } from "drizzle-orm";
import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import HostCalendarClient from "./HostCalendarClient";
import type { Metadata } from "next";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "تقویم قیمت‌گذاری اقامتگاه", robots: { index: false } };

export default async function HostCalendarPage({ searchParams }: { searchParams: Promise<{ propertyId?: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/host/calendar");
  const sp = await searchParams;

  const myProps = await db
    .select({ id: properties.id, title: properties.title, dailyPrice: properties.dailyPrice, cover: properties.coverImage })
    .from(properties)
    .innerJoin(categories, eq(properties.categoryId, categories.id))
    .where(and(eq(categories.dealType, "daily"), eq(properties.status, "published"), gt(properties.dailyPrice, 0), user.role === "admin" ? undefined as never : eq(properties.userId, user.id)))
    .orderBy(desc(properties.createdAt));

  const active = sp.propertyId ? Number(sp.propertyId) : myProps[0]?.id ?? 0;
  const activeProp = myProps.find((p) => p.id === active);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-base-content"><Icon name="Calendar1" size={24} className="text-primary" /> تقویم قیمت‌گذاری اقامتگاه</h1>
        <p className="mt-1 text-sm text-base-content/60">
          قیمت پیش‌فرض هر اقامتگاه ثابت است، اما می‌توانید برای تاریخ‌های خاص (تعطیلات، نوروز و ...) قیمت متفاوت تعریف کنید یا آن روز را بلاک کنید.
        </p>
      </div>

      {myProps.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-base-300 bg-base-100 p-10 text-center">
          <Icon name="House2" size={44} className="mx-auto text-base-content/30" />
          <div className="mt-4 font-bold text-base-content">هنوز اقامتگاه ثبت نکرده‌اید</div>
          <Link href="/submit" className="mt-4 inline-block rounded-lg bg-success px-4 py-2 text-sm font-bold text-white">+ ثبت اقامتگاه</Link>
        </div>
      ) : (
        <>
          {/* Property picker */}
          <div className="flex flex-wrap gap-2">
            {myProps.map((p) => (
              <Link key={p.id} href={`/host/calendar?propertyId=${p.id}`} className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition ${active === p.id ? "border-success/50 bg-success/10 text-success" : "border-base-300 bg-base-100 text-base-content hover:bg-base-200/60"}`}>
                {p.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.cover} alt="" className="h-6 w-6 rounded object-cover" />
                ) : null}
                <span className="line-clamp-1 max-w-[200px]">{p.title}</span>
              </Link>
            ))}
          </div>

          {activeProp ? (
            <HostCalendarClient propertyId={activeProp.id} defaultPrice={activeProp.dailyPrice ?? 0} title={activeProp.title} />
          ) : null}
        </>
      )}
    </div>
  );
}
