import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { hostRequests } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { Icon } from "@/components/Icon";
import HostRequestForm from "./HostRequestForm";
import { formatJalali } from "@/lib/jalali";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "درخواست پنل میزبانی اجاره روزانه", robots: { index: false } };

export default async function HostRequestPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/host/request");
  if (user.role === "host" || user.role === "admin") {
    // Already a host — send them to the panel
    redirect("/host");
  }

  const [existing] = await db
    .select()
    .from(hostRequests)
    .where(eq(hostRequests.userId, user.id))
    .orderBy(desc(hostRequests.createdAt))
    .limit(1);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="mb-6 text-center">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-primary/10 text-primary"><Icon name="House2" size={30} /></div>
        <h1 className="mt-3 text-2xl font-extrabold text-base-content">درخواست پنل میزبانی</h1>
        <p className="mt-2 text-sm text-base-content/60">
          برای ثبت اقامتگاه اجاره روزانه، فرم زیر را تکمیل کنید. پس از تایید مدیر، پنل میزبانی برای شما فعال می‌شود.
        </p>
      </div>

      {existing ? (
        <div className={`rounded-2xl border p-6 ${
          existing.status === "pending" ? "border-warning/30 bg-warning/10"
            : existing.status === "approved" ? "border-success/30 bg-success/10"
            : "border-error/30 bg-error/10"
        }`}>
          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-white/70 text-primary">
            <Icon name={existing.status === "pending" ? "Clock" : existing.status === "approved" ? "TickCircle" : "CloseCircle"} size={24} />
          </div>
          <div className="mt-3 text-lg font-extrabold text-base-content">
            {existing.status === "pending" ? "درخواست شما در حال بررسی است"
              : existing.status === "approved" ? "درخواست شما تایید شد"
              : "درخواست شما رد شد"}
          </div>
          <div className="mt-1 text-xs text-base-content/60 font-num">تاریخ ارسال: {formatJalali(existing.createdAt, { long: true })}</div>
          {existing.adminNote ? (
            <div className="mt-4 rounded-xl bg-base-100 p-3 text-sm">
              <div className="text-xs font-bold text-base-content/60">یادداشت مدیر:</div>
              <div className="mt-1 text-base-content">{existing.adminNote}</div>
            </div>
          ) : null}
          {existing.status === "approved" ? (
            <Link href="/host" className="btn btn-primary mt-4">
              ورود به پنل میزبان <Icon name="ArrowLeft2" size={16} />
            </Link>
          ) : null}
          {existing.status === "rejected" ? (
            <div className="mt-4 text-xs text-base-content/70">می‌توانید مجدداً درخواست خود را ارسال کنید:</div>
          ) : null}
        </div>
      ) : null}

      {(!existing || existing.status === "rejected") ? (
        <HostRequestForm defaults={{ fullName: user.name, phone: user.phone }} />
      ) : null}

      <div className="mt-8 grid gap-3 text-center md:grid-cols-4">
        {[
          { i: "DocumentText" as const, t: "ثبت درخواست" },
          { i: "SearchNormal1" as const, t: "بررسی مدیر" },
          { i: "TickCircle" as const, t: "فعال‌سازی پنل" },
          { i: "Calendar1" as const, t: "شروع رزرو" },
        ].map((s, i) => (
          <div key={i} className="card rounded-2xl border border-base-300 bg-base-100 p-4 shadow-sm">
            <div className="mx-auto grid h-11 w-11 place-items-center rounded-2xl bg-primary/10 text-primary"><Icon name={s.i} size={21} /></div>
            <div className="mt-2 text-xs font-bold text-base-content">{s.t}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
