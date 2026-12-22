/**
 * Rendered on any page that detects the DB schema hasn't been pushed yet.
 * Gives the developer a clear, step-by-step recovery path.
 */
import { Icon } from "@/components/Icon";
export function SetupNeeded({ error }: { error?: string }) {
  if (process.env.NODE_ENV === "production") return <section className="mx-auto max-w-xl px-5 py-24 text-center"><h1 className="text-2xl font-bold">سرویس موقتاً در دسترس نیست</h1><p className="mt-4 text-base-content/70">لطفاً کمی بعد دوباره تلاش کنید.</p></section>;
  return (
    <div className="mx-auto grid min-h-[80vh] max-w-3xl place-items-center px-4 py-16">
      <div className="w-full rounded-3xl border border-warning/30 bg-base-100 p-8 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-warning/10 text-warning"><Icon name="Setting2" size={25} /></div>
          <div>
            <h1 className="text-2xl font-extrabold text-base-content">راه‌اندازی اولیه لازم است</h1>
            <p className="mt-1 text-sm text-base-content/60">جداول دیتابیس هنوز ایجاد نشده‌اند.</p>
          </div>
        </div>

        <div className="mt-6 space-y-4 text-sm leading-8 text-base-content">
          <p>
            به نظر می‌رسد این اولین اجرای پروژه روی سیستم شماست. برای راه‌اندازی، دستورات زیر را
            در ترمینال (در ریشه پروژه) اجرا کنید:
          </p>

          <div className="rounded-2xl bg-neutral p-4 font-mono text-xs text-success">
            <div className="opacity-60"># ۱. مطمئن شوید PostgreSQL روی سیستم اجرا است</div>
            <div className="mt-1">brew services start postgresql <span className="text-base-content/60"># یا مطابق سیستم عامل شما</span></div>
            <div className="mt-3 opacity-60"># ۲. دیتابیس را ایجاد کنید (اگر وجود ندارد)</div>
            <div className="mt-1">createdb app_db</div>
            <div className="mt-3 opacity-60"># ۳. جداول را در دیتابیس بسازید</div>
            <div className="mt-1">npx drizzle-kit push</div>
            <div className="mt-3 opacity-60"># ۴. صفحه را ریلود کنید</div>
          </div>

          <div className="rounded-xl bg-success/10 p-4 text-xs text-success">
            <Icon name="InfoCircle" size={14} className="ml-1 inline-block align-middle" /> <b>نکته:</b> فایل <code className="rounded bg-base-100 px-1 font-mono">.env</code> باید مقدار
            <code className="mx-1 rounded bg-base-100 px-1 font-mono">DATABASE_URL</code>
            را داشته باشد — مثلاً:
            <div className="mt-2 rounded bg-base-100 p-2 font-mono text-[11px] text-base-content">
              DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db
            </div>
          </div>

          <div className="rounded-xl bg-error/10 p-4 text-xs text-error">
            <b>خطای اصلی:</b>
            <div className="mt-1 font-mono text-[11px]">{error ?? "relation \"public.categories\" does not exist"}</div>
          </div>

          <p className="text-xs text-base-content/60">
            پس از اجرای <code className="rounded bg-base-200 px-1.5 py-0.5 font-mono">npx drizzle-kit push</code>،
            داده‌های پیش‌فرض (استان‌ها، شهرها، دسته‌بندی‌ها، پکیج‌ها و ...)
            به صورت خودکار در اولین بازدید از صفحه اصلی ایجاد می‌شوند.
          </p>
        </div>
      </div>
    </div>
  );
}
