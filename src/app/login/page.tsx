import type { Metadata } from "next";
import LoginForm from "./LoginForm";
import { getSessionUser } from "@/lib/auth";
import { safeNext } from "@/lib/safe-next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "ورود به حساب کاربری",
  description: "ورود سریع و امن به املاک‌یاب با شماره موبایل و کد تایید (OTP).",
  robots: { index: false },
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const sp = await searchParams;
  const user = await getSessionUser();
  const next = safeNext(sp.next);
  // Pages that need a confirmed phone send unverified sessions here. Bouncing
  // them back would loop, so they stay and confirm the number with a new code.
  if (user?.isVerified) redirect(next ?? defaultLandingByRole(user.role));

  return (
    <div className="grid min-h-screen place-items-center overflow-hidden bg-base-200 px-4 py-10">
      {/* Sneat basic auth: 460px card with soft shapes peeking out behind it */}
      <div className="auth-shapes relative w-full max-w-[460px]">
        <section className="card relative bg-base-100 px-6 py-10 sm:p-12">
          <Link href="/" className="mb-8 flex items-center justify-center gap-2.5">
            <span className="grid size-8.5 place-items-center rounded-field bg-primary text-primary-content"><Icon name="Home2" size={22} /></span>
            <span className="text-2xl font-semibold text-base-content">املاک‌یاب</span>
          </Link>
          <h1 className="ds-title mb-1 text-base-content">خوش آمدید</h1>
          <p className="ds-body text-base-content/80">برای ورود یا ثبت‌نام، شماره موبایل خود را وارد کنید تا کد یک‌بارمصرف ارسال شود.</p>
          {user ? (
            <div role="status" className="alert alert-soft alert-warning mt-5">
              <Icon name="ShieldTick" size={20} />
              <span>شماره موبایل حساب شما هنوز تأیید نشده است. با دریافت کد یک‌بارمصرف آن را تأیید کنید تا ادامه دهید.</span>
            </div>
          ) : null}
          <LoginForm nextUrl={next ?? undefined} />
        </section>
      </div>
    </div>
  );
}

function defaultLandingByRole(role: string): string {
  switch (role) {
    case "admin": return "/admin";
    case "agency": return "/agency";
    case "host": return "/host";
    default: return "/dashboard";
  }
}
