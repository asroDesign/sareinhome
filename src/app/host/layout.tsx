import Link from "next/link";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/db";
import { hostProfiles } from "@/db/schema";
import { eq } from "drizzle-orm";
import PanelShell from "@/components/PanelShell";
import { Icon } from "@/components/Icon";
import HostAccessGuard from "./HostAccessGuard";

export default async function HostLayout({ children }: { children: ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/host");

  if (user.role !== "host" && user.role !== "admin") {
    return (
      <div className="mx-auto grid min-h-[70vh] max-w-lg place-items-center px-4 py-10 text-center">
        <div>
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-warning/15 text-warning"><Icon name="House2" size={30} /></div>
          <h1 className="mt-4 text-xl font-extrabold text-base-content">پنل میزبانی هنوز فعال نیست</h1>
          <p className="mt-2 text-sm text-base-content/60">
            برای دسترسی به پنل میزبان اجاره روزانه، ابتدا درخواست خود را ارسال کنید.
            پس از تایید مدیر، پنل برای شما فعال می‌شود.
          </p>
          <div className="mt-6 flex justify-center gap-2">
            <Link href="/host/request" className="btn btn-primary rounded-xl px-5">
              <Icon name="Send2" size={17} /> ارسال درخواست میزبانی
            </Link>
            <Link href="/dashboard" className="btn btn-outline rounded-xl px-5">
              پنل کاربری
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const [profile] = user.role === "host"
    ? await db.select({ identityStatus: hostProfiles.identityStatus, activityBlocked: hostProfiles.activityBlocked }).from(hostProfiles).where(eq(hostProfiles.hostId, user.id)).limit(1)
    : [];
  const accessAllowed = user.role === "admin" || (profile?.identityStatus === "verified" && !profile.activityBlocked);

  return (
    <PanelShell
      user={user}
      title="پنل میزبان"
      accent="from-warning to-accent"
      links={[
        { href: "/host", label: "پیشخوان", icon: "Home2" },
        { href: "/host/verification", label: "احراز هویت و حساب تسویه", icon: "Warning2" },
        { href: "/host/listings", label: "اقامتگاه‌های من", icon: "House2" },
        { href: "/host/bookings", label: "رزروها", icon: "Calendar1" },
        { href: "/host/inquiries", label: "استعلام‌های ورودی", icon: "MessageQuestion" },
        { href: "/host/calendar", label: "تقویم و قیمت‌گذاری", icon: "Calendar" },
        { href: "/host/wallet", label: "مالی و تسویه", icon: "Wallet2" },
      ]}
    >
      <HostAccessGuard allowed={accessAllowed}>{children}</HostAccessGuard>
    </PanelShell>
  );
}
