"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Icon } from "@/components/Icon";

export type AdminUserFormValue = {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  role: string;
  isVerified: boolean;
};

export default function UserForm({ user }: { user?: AdminUserFormValue }) {
  const router = useRouter();
  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [role, setRole] = useState(user?.role ?? "user");
  const [isVerified, setIsVerified] = useState(user?.isVerified ?? false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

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
    <form onSubmit={submit} className="card rounded-3xl border border-base-300 bg-base-100 shadow-sm">
      <div className="card-body gap-6 p-5 sm:p-7">
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="form-control gap-2">
            <span className="label-text font-bold">نام و نام خانوادگی</span>
            <input required minLength={2} maxLength={128} value={name} onChange={(event) => setName(event.target.value)} className="input input-bordered w-full" autoComplete="name" />
          </label>
          <label className="form-control gap-2">
            <span className="label-text font-bold">شماره موبایل</span>
            <input required type="tel" dir="ltr" inputMode="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="09123456789" className="input input-bordered w-full text-left font-mono" autoComplete="tel" />
            <span className="text-xs text-base-content/50">برای ورود کاربر، کد یک‌بارمصرف به این شماره ارسال می‌شود.</span>
          </label>
          <label className="form-control gap-2">
            <span className="label-text font-bold">ایمیل <span className="font-normal text-base-content/50">(اختیاری)</span></span>
            <input type="email" maxLength={160} dir="ltr" value={email} onChange={(event) => setEmail(event.target.value)} className="input input-bordered w-full text-left" autoComplete="email" />
          </label>
          <label className="form-control gap-2">
            <span className="label-text font-bold">نقش کاربر</span>
            <select value={role} onChange={(event) => setRole(event.target.value)} className="select select-bordered w-full">
              <option value="user">کاربر</option>
              <option value="agency">آژانس</option>
              <option value="host">میزبان</option>
              <option value="admin">مدیر</option>
            </select>
          </label>
        </div>

        <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-base-300 bg-base-200/50 p-4">
          <input type="checkbox" checked={isVerified} onChange={(event) => setIsVerified(event.target.checked)} className="checkbox checkbox-primary" />
          <span>
            <span className="block text-sm font-bold">حساب تایید شده</span>
            <span className="mt-1 block text-xs text-base-content/55">وضعیت تایید شماره و حساب کاربر را مشخص می‌کند.</span>
          </span>
        </label>

        {error ? <div role="alert" className="alert alert-error text-sm"><Icon name="Warning2" size={18} /><span>{error}</span></div> : null}
        <div className="flex flex-wrap justify-end gap-2 border-t border-base-200 pt-5">
          <button type="button" onClick={() => router.push("/admin/users")} className="btn btn-ghost">انصراف</button>
          <button type="submit" disabled={saving} className="btn btn-primary min-w-36">
            {saving ? <span className="loading loading-spinner loading-sm" /> : <Icon name="TickCircle" size={17} />}
            {saving ? "در حال ذخیره" : user ? "ذخیره تغییرات" : "ایجاد کاربر"}
          </button>
        </div>
      </div>
    </form>
  );
}
