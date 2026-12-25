import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import PanelShell from "@/components/PanelShell";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/dashboard");

  return (
    <PanelShell
      user={user}
      title="پنل کاربری"
      accent="from-primary to-secondary"
      links={[
        { href: "/dashboard", label: "پیشخوان", icon: "Home2" },
        { href: "/dashboard/listings", label: "آگهی‌های من", icon: "ClipboardText" },
        { href: "/dashboard/favorites", label: "علاقه‌مندی‌ها", icon: "Heart" },
        { href: "/dashboard/inquiries", label: "استعلام‌های من", icon: "Sms" },
        { href: "/dashboard/viewings", label: "قرار بازدیدها", icon: "Calendar1" },
        { href: "/dashboard/crm", label: "پیگیری مشتریان", icon: "People" },
        { href: "/dashboard/chats", label: "چت‌های من", icon: "Messages2" },
        { href: "/dashboard/tickets", label: "تیکت‌های من", icon: "Ticket" },
        { href: "/dashboard/bookings", label: "رزروهای من", icon: "Calendar1" },
        { href: "/dashboard/wallet", label: "کیف پول", icon: "Wallet2" },
        { href: "/dashboard/settings", label: "تنظیمات حساب", icon: "Setting2" },
        { href: "/host/request", label: "درخواست میزبانی", icon: "Gift" },
      ]}
    >
      {children}
    </PanelShell>
  );
}
