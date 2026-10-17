import type { Metadata } from "next";
import LoginForm from "./LoginForm";
import { getSessionUser } from "@/lib/auth";
import { redirect } from "next/navigation";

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
      <div className="grid w-full items-stretch overflow-hidden rounded-3xl bg-white shadow-[0_30px_80px_-20px_rgba(15,23,42,0.15)] md:grid-cols-2">
        {/* Left: form */}
        <div className="p-8 md:p-12">
          <div className="mb-8 flex items-center gap-2">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
                <path d="M12 2.1 2 10h3v10h5v-6h4v6h5V10h3z" />
              </svg>
            </span>
            <span className="text-lg font-extrabold text-slate-900">املاک‌یاب</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">ورود به حساب</h1>
          <p className="mt-2 text-sm text-slate-500">
            برای ورود یا ثبت‌نام، شماره موبایل خود را وارد کنید. کد یکبار مصرف ارسال می‌شود.
          </p>
          <LoginForm nextUrl={sp.next} />
        </div>

        {/* Right: illustration */}
        <div className="relative hidden overflow-hidden bg-gradient-to-br from-emerald-500 via-teal-600 to-cyan-700 p-10 text-white md:block">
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
                🎯 سریع و امن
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
                { i: "🔐", t: "امنیت بالا با OTP" },
                { i: "⚡", t: "بدون رمز عبور" },
                { i: "📱", t: "پنل موبایل فرست" },
                { i: "🎨", t: "طراحی شیک" },
              ].map((f) => (
                <div key={f.t} className="flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 p-3 backdrop-blur">
                  <span className="text-lg">{f.i}</span>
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
