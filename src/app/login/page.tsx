import type { Metadata } from "next";
import LoginForm from "./LoginForm";
import { getSessionUser } from "@/lib/auth";
import { redirect } from "next/navigation";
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
  if (user) redirect(sp.next || defaultLandingByRole(user.role));

  return (
    <div className="mx-auto grid min-h-[calc(100vh-140px)] max-w-6xl place-items-center px-4 py-10">
      <div className="card grid w-full items-stretch overflow-hidden border border-base-300 bg-base-100 shadow-xl md:grid-cols-2">
        {/* Left: form */}
        <div className="card-body justify-center p-8 md:p-12">
          <div className="mb-8 flex items-center gap-2">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary text-primary-content">
              <Icon name="Home2" size={20} variant="Bold" />
            </span>
            <span className="text-lg font-extrabold text-base-content">املاک‌یاب</span>
          </div>
          <h1 className="text-2xl font-extrabold text-base-content">ورود به حساب</h1>
          <p className="mt-2 text-sm text-base-content/60">
            برای ورود یا ثبت‌نام، شماره موبایل خود را وارد کنید. کد یکبار مصرف ارسال می‌شود.
          </p>
          <LoginForm nextUrl={sp.next} />
        </div>

        {/* Right: illustration */}
        <div className="relative hidden overflow-hidden bg-gradient-to-br from-success via-secondary to-info p-10 text-white md:block">
          <div className="absolute inset-0 opacity-10">
            <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <pattern id="lg" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" strokeWidth="1" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#lg)" />
            </svg>
          </div>
          <div className="relative z-10 flex h-full flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-3 py-1 text-[11px] font-medium backdrop-blur">
                <Icon name="Sparkles" size={14} /> سریع و امن
              </div>
              <div className="mt-6 text-3xl font-extrabold leading-relaxed">
                خانه‌ی رویایی‌ات را
                <br />
                یک کد فاصله دارد.
              </div>
              <p className="mt-4 text-sm leading-8 text-white/85">
                با شماره موبایل و بدون رمز عبور وارد شوید. ثبت آگهی، مدیریت پروفایل، چت با آگهی‌دهندگان و رزرو روزانه — همه در یک پنل ساده و شیک.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              {[
                { i: "Lock1", t: "امنیت بالا با OTP" },
                { i: "EyeSlash", t: "بدون رمز عبور" },
                { i: "Sms", t: "پنل موبایل‌محور" },
                { i: "Sparkles", t: "طراحی شیک" },
              ].map((f) => (
                <div key={f.t} className="flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 p-3 backdrop-blur">
                  <Icon name={f.i as "Lock1" | "EyeSlash" | "Sms" | "Sparkles"} size={18} />
                  <span className="font-semibold">{f.t}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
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
