import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import AdminShell from "./AdminShell";
import { Icon } from "@/components/Icon";

export const metadata: Metadata = {
  title: "پنل مدیریت",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "admin") {
    return (
      <div className="mx-auto grid min-h-[60vh] max-w-md place-items-center px-4 py-10 text-center">
        <div>
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-base-200 text-base-content/60"><Icon name="Lock1" size={30} /></div>
          <h1 className="mt-4 text-xl font-extrabold text-base-content">دسترسی مجاز نیست</h1>
          <p className="mt-2 text-sm text-base-content/60">
            برای دسترسی به پنل مدیریت باید با حساب مدیر وارد شوید.
          </p>
          <Link href="/" className="btn btn-primary mt-6 rounded-xl px-5">
            بازگشت به خانه
          </Link>
        </div>
      </div>
    );
  }
  return <AdminShell user={user}>{children}</AdminShell>;
}
