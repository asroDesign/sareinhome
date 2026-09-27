import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { hostRequests } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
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
        <div className="text-5xl">🏖️</div>
        <h1 className="mt-3 text-2xl font-extrabold text-slate-900">درخواست پنل میزبانی</h1>
        <p className="mt-2 text-sm text-slate-500">
          برای ثبت اقامتگاه اجاره روزانه، فرم زیر را تکمیل کنید. پس از تایید مدیر، پنل میزبانی برای شما فعال می‌شود.
        </p>
      </div>

      {existing ? (
        <div className={`rounded-2xl border p-6 ${
          existing.status === "pending" ? "border-amber-200 bg-amber-50"
            : existing.status === "approved" ? "border-emerald-200 bg-emerald-50"
            : "border-rose-200 bg-rose-50"
        }`}>
          <div className="text-4xl">
            {existing.status === "pending" ? "⏳" : existing.status === "approved" ? "✅" : "❌"}
          </div>
          <div className="mt-3 text-lg font-extrabold text-slate-900">
            {existing.status === "pending" ? "درخواست شما در حال بررسی است"
              : existing.status === "approved" ? "درخواست شما تایید شد"
              : "درخواست شما رد شد"}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-num">تاریخ ارسال: {formatJalali(existing.createdAt, { long: true })}</div>
          {existing.adminNote ? (
            <div className="mt-4 rounded-xl bg-white p-3 text-sm">
              <div className="text-xs font-bold text-slate-500">یادداشت مدیر:</div>
              <div className="mt-1 text-slate-700">{existing.adminNote}</div>
            </div>
          ) : null}
          {existing.status === "approved" ? (
            <Link href="/host" className="mt-4 inline-block rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white">
              ورود به پنل میزبان →
            </Link>
          ) : null}
          {existing.status === "rejected" ? (
            <div className="mt-4 text-xs text-slate-600">می‌توانید مجدداً درخواست خود را ارسال کنید:</div>
          ) : null}
        </div>
      ) : null}

      {(!existing || existing.status === "rejected") ? (
        <HostRequestForm defaults={{ fullName: user.name, phone: user.phone }} />
      ) : null}

      <div className="mt-8 grid gap-3 text-center md:grid-cols-4">
        {[
          { i: "📝", t: "ثبت درخواست" },
          { i: "🔍", t: "بررسی مدیر" },
          { i: "✅", t: "فعال‌سازی پنل" },
          { i: "🎉", t: "شروع رزرو" },
        ].map((s, i) => (
          <div key={i} className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="text-3xl">{s.i}</div>
            <div className="mt-2 text-xs font-bold text-slate-800">{s.t}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
