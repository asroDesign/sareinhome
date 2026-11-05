import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import PanelShell from "@/components/PanelShell";
import { Icon } from "@/components/Icon";

export default async function AgencyLayout({ children }: { children: ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/agency");

  if (user.role !== "agency" && user.role !== "admin") {
    return (
      <div className="mx-auto grid min-h-[70vh] max-w-lg place-items-center px-4 py-10 text-center">
        <div>
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-primary/10 text-primary"><Icon name="Buildings2" size={30} /></div>
          <h1 className="mt-4 text-xl font-extrabold text-slate-900">پنل آژانس در دسترس نیست</h1>
          <p className="mt-2 text-sm text-slate-500">
            برای دسترسی به پنل آژانس، حساب شما باید نقش «آژانس» داشته باشد.
            لطفاً با پشتیبانی تماس بگیرید تا حساب شما ارتقا داده شود.
          </p>
          <div className="mt-6 flex justify-center gap-2">
            <Link href="/support" className="btn btn-primary rounded-xl px-5">تماس با پشتیبانی</Link>
            <Link href="/dashboard" className="btn btn-outline rounded-xl px-5">پنل کاربری</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <PanelShell
      user={user}
      title="پنل آژانس"
      accent="from-indigo-500 to-purple-600"
      links={[
        { href: "/agency", label: "پیشخوان", icon: "Home2" },
        { href: "/agency/listings", label: "آگهی‌های آژانس", icon: "House2" },
        { href: "/agency/case-files", label: "فایل‌های مشتری", icon: "Folder2" },
        { href: "/agency/chats", label: "چت با مشتریان", icon: "Messages2" },
        { href: "/agency/tickets", label: "تیکت‌های آژانس", icon: "Ticket" },
        { href: "/agency/profile", label: "پروفایل آژانس", icon: "Buildings2" },
        { href: "/agency/subscription", label: "اشتراک", icon: "Crown1" },
      ]}
    >
      {children}
    </PanelShell>
  );
}
