"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Icon, type IconName } from "@/components/Icon";

export type AdminUserFormValue = {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  role: string;
  isVerified: boolean;
};

const ROLE_OPTIONS: Array<{ value: string; label: string; description: string; icon: IconName }> = [
  { value: "user", label: "کاربر عادی", description: "ثبت آگهی و استفاده از امکانات حساب کاربری", icon: "User" },
  { value: "agency", label: "آژانس املاک", description: "مدیریت آژانس و انتشار آگهی‌های ملکی", icon: "Buildings2" },
  { value: "host", label: "میزبان", description: "مدیریت اقامتگاه‌ها، تقویم و رزروها", icon: "House2" },
  { value: "admin", label: "مدیر سامانه", description: "دسترسی مدیریتی به بخش‌های پنل", icon: "Lock1" },
];

export default function UserForm({ user }: { user?: AdminUserFormValue }) {
  const router = useRouter();
  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [role, setRole] = useState(user?.role ?? "user");
  const [isVerified, setIsVerified] = useState(user?.isVerified ?? false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const selectedRole = ROLE_OPTIONS.find((option) => option.value === role) ?? ROLE_OPTIONS[0];
  const previewName = name.trim() || "نام کاربر";

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const response = await fetch(user ? `/api/admin/users/${user.id}` : "/api/admin/users", {
        method: user ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, email: email || null, role, isVerified }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        setError(data.error ?? "ذخیره اطلاعات کاربر انجام نشد.");
        return;
      }
      router.push("/admin/users");
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد. دوباره تلاش کنید.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
      <form onSubmit={submit} className="space-y-5">
        <section className="card rounded-3xl border border-base-300 bg-base-100 shadow-sm">
          <div className="card-body gap-5 p-5 sm:p-7">
            <div className="flex items-start gap-3 border-b border-base-200 pb-5">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary"><Icon name="User" size={20} /></span>
              <div><h2 className="font-extrabold text-base-content">اطلاعات حساب</h2><p className="mt-1 text-xs leading-6 text-base-content/55">اطلاعات تماس و مشخصات نمایشی کاربر را وارد کنید.</p></div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="form-control gap-2">
                <span className="label-text font-bold">نام و نام خانوادگی <span className="text-error">*</span></span>
                <input required minLength={2} maxLength={128} value={name} onChange={(event) => setName(event.target.value)} placeholder="مثلاً سارا محمدی" className="input input-bordered w-full bg-base-100" autoComplete="name" />
              </label>
              <label className="form-control gap-2">
                <span className="label-text font-bold">شماره موبایل <span className="text-error">*</span></span>
                <input required type="tel" dir="ltr" inputMode="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="09123456789" className="input input-bordered w-full bg-base-100 text-left font-mono" autoComplete="tel" />
                <span className="text-[11px] leading-5 text-base-content/50">ورود کاربر با کد یک‌بارمصرف این شماره انجام می‌شود.</span>
              </label>
              <label className="form-control gap-2 sm:col-span-2">
                <span className="label-text font-bold">نشانی ایمیل <span className="font-normal text-base-content/45">(اختیاری)</span></span>
                <input type="email" maxLength={160} dir="ltr" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" className="input input-bordered w-full bg-base-100 text-left" autoComplete="email" />
              </label>
            </div>
          </div>
        </section>

        <section className="card rounded-3xl border border-base-300 bg-base-100 shadow-sm">
          <div className="card-body gap-5 p-5 sm:p-7">
            <div className="flex items-start gap-3 border-b border-base-200 pb-5">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-secondary/10 text-secondary"><Icon name="Lock1" size={20} /></span>
              <div><h2 className="font-extrabold text-base-content">نقش و دسترسی</h2><p className="mt-1 text-xs leading-6 text-base-content/55">نقش متناسب با نوع فعالیت حساب را انتخاب کنید.</p></div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {ROLE_OPTIONS.map((option) => {
                const active = role === option.value;
                return (
                  <button type="button" key={option.value} aria-pressed={active} onClick={() => setRole(option.value)} className={`group flex min-h-28 items-start gap-3 rounded-2xl border p-4 text-right transition ${active ? "border-primary bg-primary/5 ring-2 ring-primary/15" : "border-base-300 bg-base-100 hover:border-primary/40 hover:bg-base-200/40"}`}>
                    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl transition ${active ? "bg-primary text-primary-content" : "bg-base-200 text-base-content/55 group-hover:text-primary"}`}><Icon name={option.icon} size={18} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2 font-bold text-base-content">
                        {option.label}
                        {active ? <Icon name="TickCircle" size={16} className="text-primary" /> : null}
                      </span>
                      <span className="mt-1 block text-[11px] leading-5 text-base-content/55">{option.description}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            <label className={`flex cursor-pointer items-center justify-between gap-4 rounded-2xl border p-4 transition ${isVerified ? "border-success/30 bg-success/5" : "border-base-300 bg-base-200/35"}`}>
              <span className="flex items-center gap-3">
                <span className={`grid h-10 w-10 place-items-center rounded-xl ${isVerified ? "bg-success/10 text-success" : "bg-base-300/60 text-base-content/50"}`}><Icon name="BadgeCheck" size={19} /></span>
                <span><span className="block text-sm font-bold">حساب تایید شده</span><span className="mt-1 block text-[11px] text-base-content/55">وضعیت تایید این حساب را در سامانه مشخص می‌کند.</span></span>
              </span>
              <input type="checkbox" checked={isVerified} onChange={(event) => setIsVerified(event.target.checked)} className="toggle toggle-success shrink-0" aria-label="تایید حساب کاربر" />
            </label>
          </div>
        </section>

        {error ? <div role="alert" className="alert alert-error rounded-2xl text-sm"><Icon name="Warning2" size={18} /><span>{error}</span></div> : null}
        <div className="flex flex-wrap justify-end gap-2 rounded-2xl border border-base-300 bg-base-100 p-3 shadow-sm sm:p-4">
          <button type="button" onClick={() => router.push("/admin/users")} className="btn btn-ghost">انصراف</button>
          <button type="submit" disabled={saving} className="btn btn-primary min-w-40 shadow-sm">
            {saving ? <span className="loading loading-spinner loading-sm" /> : <Icon name={user ? "TickCircle" : "AddSquare"} size={17} />}
            {saving ? "در حال ذخیره" : user ? "ذخیره تغییرات" : "ایجاد کاربر"}
          </button>
        </div>
      </form>

      <aside className="space-y-4 xl:sticky xl:top-6">
        <section className="overflow-hidden rounded-3xl border border-base-300 bg-base-100 shadow-sm">
          <div className="bg-primary px-5 py-5 text-primary-content">
            <div className="flex items-center justify-between gap-3">
              <div><div className="text-[11px] font-bold text-primary-content/65">پیش‌نمایش حساب</div><div className="mt-1 text-sm font-extrabold">نمای کاربر در سامانه</div></div>
              <Icon name="People" size={22} className="text-primary-content/75" />
            </div>
          </div>
          <div className="p-5">
            <div className="flex items-center gap-3">
              <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-primary/10 text-xl font-black text-primary">{previewName.slice(0, 1)}</div>
              <div className="min-w-0"><div className="truncate font-extrabold text-base-content">{previewName}</div><div className="mt-1 text-xs text-base-content/50">{user ? `شناسه ${user.id}` : "کاربر جدید"}</div></div>
            </div>
            <div className="mt-5 space-y-3 border-t border-base-200 pt-4 text-xs">
              <div className="flex items-center justify-between gap-3"><span className="text-base-content/50">شماره موبایل</span><span dir="ltr" className="font-mono font-bold text-base-content">{phone || "—"}</span></div>
              <div className="flex items-center justify-between gap-3"><span className="text-base-content/50">ایمیل</span><span dir="ltr" className="max-w-40 truncate font-medium text-base-content">{email || "—"}</span></div>
              <div className="flex items-center justify-between gap-3"><span className="text-base-content/50">نقش</span><span className="badge badge-primary badge-outline">{selectedRole.label}</span></div>
              <div className="flex items-center justify-between gap-3"><span className="text-base-content/50">وضعیت تایید</span><span className={`badge ${isVerified ? "badge-success" : "badge-ghost"}`}>{isVerified ? "تایید شده" : "تایید نشده"}</span></div>
            </div>
          </div>
        </section>

        <div className="rounded-2xl border border-info/20 bg-info/5 p-4">
          <div className="flex items-start gap-3 text-info"><Icon name="InfoCircle" size={18} className="mt-0.5 shrink-0" /><div><div className="text-xs font-extrabold">ورود امن با موبایل</div><p className="mt-1 text-[11px] leading-6 text-base-content/60">برای حساب تازه رمز عبور تعریف نمی‌شود. کاربر با شماره ثبت‌شده و کد یک‌بارمصرف وارد خواهد شد.</p></div></div>
        </div>
      </aside>
    </div>
  );
}
